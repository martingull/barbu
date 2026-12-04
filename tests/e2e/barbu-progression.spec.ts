import { expect, test } from "@playwright/test";
import { finishBarbuForProgression } from "../fixtures/barbuProgressionFixture";
import { barbuMatchPerformance } from "../../src/domain/barbuAchievements";
import { barbuSaveKey, saveBarbuSession } from "../../src/persistence/barbuSave";
import { expectProgressionResultLayout } from "../fixtures/progressionResultLayout";
import { trickReviewDelay } from "../../src/presentation/trickPlayback";

test("Barbu resumes the chosen difficulty and records the final contract once", async ({ page }, info) => {
  const { before, session } = finishBarbuForProgression(8, "jack");
  const match = barbuMatchPerformance(session)!;
  expect(match.won).toBe(true);
  const saved = saveBarbuSession({ ...before, matchId: "barbu-progression-win" }, "2026-12-04")!;
  await page.addInitScript(({ key, saved }) => {
    if (!sessionStorage.getItem("barbu-progression-seeded")) {
      localStorage.setItem(key, JSON.stringify(saved)); sessionStorage.setItem("barbu-progression-seeded", "yes");
    }
  }, { key: barbuSaveKey, saved });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Barbu", exact: true }).click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
  const picker = page.getByRole("group", { name: "New match opponents" });
  await expect(page.getByRole("region", { name: "Challenges" }).getByRole("listitem")).toHaveCount(6);
  await picker.getByText("Black Lady", { exact: true }).click();
  await page.getByRole("button", { name: "Continue Play Barbu", exact: true }).click();
  await expect(page.locator(".table-play-topbar")).toContainText("Easy");
  if (before.dominoHand!.legalCardIds.length) {
    const id = before.dominoHand!.legalCardIds.find(id => !session.dominoHand!.playerHand.some(card => card.id === id))!;
    const card = before.dominoHand!.playerHand.find(card => card.id === id)!;
    await page.getByLabel("Your Domino hand", { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
    await page.getByRole("button", { name: "Place card", exact: true }).click();
  } else await page.getByRole("button", { name: "Pass", exact: true }).click();
  await expect(page.getByRole("region", { name: "Match achievements" })).toContainText(`${match.stars} / 3 stars`);
  await expect(page.getByRole("region", { name: "New milestone" })).toContainText("First victory");
  await expectProgressionResultLayout(page);
  await page.screenshot({ path: info.outputPath("barbu-session-result.png"), fullPage: true, scale: "css" });
  expect(await page.evaluate(key => localStorage.getItem(key), barbuSaveKey)).toBeNull();
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await picker.getByText("Jack of Clubs", { exact: true }).click();
  const records = page.getByRole("region", { name: "Personal records" });
  await expect(records).toContainText("Sessions completed");
  const prior = await records.textContent();
  await page.reload();
  await page.getByRole("button", { name: "Open Barbu", exact: true }).click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
  await expect(records).toHaveText(prior!);
  await expect(page.getByRole("button", { name: "Continue Play Barbu", exact: true })).toHaveCount(0);
});

test("Barbu keeps the trick table stable and shows the remaining hand during review", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Barbu", exact: true }).click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
  await page.getByRole("group", { name: "New match opponents" }).getByText("Jack of Clubs", { exact: true }).click();
  await page.getByRole("button", { name: "Play Barbu", exact: true }).click();
  await page.getByRole("button", { name: "Start hand", exact: true }).click();
  const table = page.getByLabel("No Hearts hand table", { exact: true }), bounds = (await table.boundingBox())!;
  await page.locator(".full-hand-card.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  await expect(page.getByLabel("Your remaining No Hearts hand", { exact: true }).locator(".full-hand-card")).toHaveCount(12);
  await expect(page.getByRole("button", { name: "Next trick", exact: true })).toBeInViewport({ ratio: 1 });
  expect((await table.boundingBox())!.height).toBeCloseTo(bounds.height, 0);
  await page.screenshot({ path: info.outputPath("barbu-reviewed-trick.png"), scale: "css" });
  await page.getByRole("button", { name: "Next trick", exact: true }).click();
  expect((await table.boundingBox())!.height).toBeCloseTo(bounds.height, 0);
});

test("Barbu automatic pacing is configured in Settings and guided tricks remain manual", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("switch", { name: "Automatically advance Barbu tricks" }).click();
  await expect(page.getByRole("switch", { name: "Automatically advance Whist tricks" })).toHaveAttribute("aria-checked", "false");
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await page.getByRole("button", { name: "Open Barbu", exact: true }).click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
  await page.getByRole("button", { name: "Play Barbu", exact: true }).click();
  await page.getByRole("button", { name: "Start hand", exact: true }).click();
  await page.clock.install();
  await page.locator(".full-hand-card.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  await expect(page.getByRole("button", { name: "Next trick", exact: true })).toBeVisible();
  await page.clock.runFor(trickReviewDelay + 100);
  await expect(page.getByRole("button", { name: "Play card", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("tab", { name: "Guided", exact: true }).click();
  await page.getByRole("button", { name: "Start guided hand", exact: true }).click();
  await page.getByRole("button", { name: "Deal guided hand", exact: true }).click();
  await page.locator(".full-hand-card.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  await page.clock.runFor(trickReviewDelay + 100);
  await expect(page.getByRole("button", { name: "Next trick", exact: true })).toBeVisible();
});
