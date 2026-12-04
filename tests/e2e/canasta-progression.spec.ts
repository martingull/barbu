import { expectProgressionResultLayout } from "../fixtures/progressionResultLayout";
import { expect, test, type Page } from "@playwright/test";
import { createCanastaSession, transitionCanastaSession, canastaComplete, type CanastaSession } from "../../src/domain/canastaSession";
import { canastaObservation, chooseCanastaAction } from "../../src/domain/canastaPolicy";
import { canastaMatchPerformance } from "../../src/domain/canastaAchievements";
import { canastaSaveKey, saveCanastaSession } from "../../src/persistence/canastaSave";

test.skip(process.env.VITE_CANASTA_PREVIEW !== "1" && process.env.BARBU_PACKAGED_PREVIEW !== "1", "Requires Canasta preview.");
const picker = (page: Page) => page.getByRole("group", { name: "New match opponents" });
const stored = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), canastaSaveKey);
async function openPlay(page: Page) {
  await page.goto("/?preview=canasta");
  await page.getByRole("button", { name: "Open Canasta", exact: true }).click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
}
for (const width of [320, 360, 820]) {
  test(`Canasta progression and stable board at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : width === 360 ? 740 : 1180 });
    await page.addInitScript(() => localStorage.setItem("barbu.practiceSeed.v1", "3"));
    await openPlay(page);
    await picker(page).getByText("Jack of Clubs", { exact: true }).click();
    const challenges = page.getByRole("region", { name: "Challenges" });
    await expect(challenges.getByRole("listitem")).toHaveCount(6);
    await expect(challenges).toContainText("Win a match against Barbu");
    await page.screenshot({ path: info.outputPath("canasta-play.png"), fullPage: true, scale: "css" });
    await page.getByRole("button", { name: "Play Canasta", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("Easy");
    await expect(page.getByLabel("Canasta players")).toContainText("North · Partner");
    const board = page.locator(".canasta-table"), before = (await board.boundingBox())!;
    const draw = page.getByRole("button", { name: "Draw stock", exact: true }).last();
    await expect(draw).toBeInViewport({ ratio: 1 });
    await draw.click();
    await expect(page.getByRole("button", { name: "Meld cards", exact: true })).toBeVisible();
    expect((await board.boundingBox())!.height).toBeCloseTo(before.height, 0);
    const controls = (await page.locator(".table-play-panel > .action-row").boundingBox())!;
    expect(controls.y + controls.height).toBeLessThanOrEqual(await page.evaluate(() => innerHeight));
    await page.screenshot({ path: info.outputPath("canasta-hand.png"), scale: "css" });
    const position = await stored(page);
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await picker(page).getByText("Black Lady", { exact: true }).click();
    expect(await stored(page)).toEqual(position);
    await page.getByRole("button", { name: "Continue Canasta", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("Easy");
  });
}

function winningMatch(): CanastaSession {
  let session = createCanastaSession(3, "jack");
  for (let i = 0; i < 8000 && !canastaComplete(session); i++) {
    session = transitionCanastaSession(session, session.hand.phase === "complete" ? { type: "next", seed: session.handNumber + 3 }
      : chooseCanastaAction(canastaObservation(session), session.hand.turn % 2 ? "jack" : "barbu"));
  }
  if (!canastaMatchPerformance(session)?.won) throw Error("Expected a winning Canasta match");
  return { ...session, matchId: "canasta-progression-win" };
}
test("Canasta recovers a completed match, scrolls its result and records it once", async ({ page }, info) => {
  const session = winningMatch(), performance = canastaMatchPerformance(session)!;
  await page.setViewportSize({ width: 360, height: 740 });
  await page.addInitScript(({ key, value }) => {
    if (!sessionStorage.getItem("canasta-seeded")) {
      localStorage.setItem(key, JSON.stringify(value)); sessionStorage.setItem("canasta-seeded", "yes");
    }
  }, { key: canastaSaveKey, value: saveCanastaSession(session, "2026-12-04T12:00:00Z") });
  await openPlay(page);
  await page.getByRole("button", { name: "Continue Canasta", exact: true }).click();
  await expect(page.getByRole("region", { name: "Match achievements" })).toContainText(`${performance.stars} / 3 stars`);
  await expect(page.getByRole("region", { name: "New milestone" })).toContainText("First victory");
  await expectProgressionResultLayout(page);
  await expect(page.locator(".app-shell")).not.toHaveClass(/fixed-play-screen/);
  await expect(page.getByRole("button", { name: "Replay hand", exact: true })).toHaveCount(0);
  const score = page.getByLabel("Canasta hand scoring"), review = page.getByRole("button", { name: "Review your decisions", exact: true });
  expect((await score.boundingBox())!.y + (await score.boundingBox())!.height).toBeLessThanOrEqual((await review.boundingBox())!.y + 1);
  await page.screenshot({ path: info.outputPath("canasta-result.png"), fullPage: true, scale: "css" });
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await picker(page).getByText("Jack of Clubs", { exact: true }).click();
  const records = page.getByRole("region", { name: "Personal records" });
  await expect(records).toContainText("Matches completed");
  const prior = await records.textContent();
  await page.getByRole("button", { name: "Continue Canasta", exact: true }).click();
  await expect(page.getByRole("region", { name: "New milestone" })).toHaveCount(0);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await expect(records).toHaveText(prior!);
  await openPlay(page);
  await expect(records).toHaveText(prior!);
});
