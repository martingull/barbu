import { expectProgressionResultLayout } from "../fixtures/progressionResultLayout";
import { expect, test, type Page } from "@playwright/test";
import { createEuchreSession, euchreComplete, euchrePosition, transitionEuchreSession, type EuchreSession } from "../../src/domain/euchreSession";
import { advanceEuchreOpponents, chooseEuchreAction } from "../../src/domain/euchrePolicy";
import { euchreMatchPerformance } from "../../src/domain/euchreAchievements";
import { saveEuchreSession, euchreSaveKey } from "../../src/persistence/euchreSave";
import { expectTrickReviewLayout } from "../fixtures/trickReviewLayout";
import { trickReviewDelay } from "../../src/presentation/trickPlayback";

const picker = (page: Page) => page.getByRole("group", { name: "New match opponents" });
const challenges = (page: Page) => page.getByRole("region", { name: "Challenges" });
const table = (page: Page) => page.getByLabel("Euchre card table", { exact: true });
const next = (page: Page) => page.getByRole("button", { name: "Next trick", exact: true });
const saved = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), euchreSaveKey);
async function openPlay(page: Page) {
  await page.goto("/?preview=euchre&tab=learn&seed=1");
  await page.getByRole("tab", { name: "Play", exact: true }).click();
}
async function play(page: Page) {
  await page.getByLabel("Your Euchre hand", { exact: true }).locator("button.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
}
for (const width of [320, 360, 820]) {
  test(`Euchre progression and stable trick review at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : width === 360 ? 740 : 1180 });
    await openPlay(page);
    await picker(page).getByText("Jack of Clubs", { exact: true }).click();
    await expect(challenges(page).getByRole("listitem")).toHaveCount(6);
    await expect(challenges(page)).toContainText("Win a game against Barbu");
    await expect(challenges(page).getByRole("button")).toHaveCount(0);
    await page.screenshot({ path: info.outputPath("euchre-play.png"), fullPage: true, scale: "css" });
    await page.getByRole("button", { name: "Play Euchre", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("Easy");
    await page.getByRole("button", { name: "Order up", exact: true }).click();
    const before = (await table(page).boundingBox())!;
    await play(page);
    await expect(next(page)).toBeInViewport({ ratio: 1 });
    await expect(table(page).locator(".table-card.winning")).toHaveCount(1);
    await expect(page.getByLabel("Your Euchre hand").locator(".hand-card")).toHaveCount(4);
    await expect(page.getByLabel("Your Euchre hand").locator("button")).toHaveCount(0);
    await page.waitForTimeout(450);
    await expectTrickReviewLayout(table(page));
    const reviewing = (await table(page).boundingBox())!;
    expect(reviewing.height).toBeCloseTo(before.height, 0);
    expect(reviewing.y).toBeCloseTo(before.y, 0);
    await page.screenshot({ path: info.outputPath("euchre-trick.png"), scale: "css" });
    await next(page).click();
    const position = await saved(page);
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await picker(page).getByText("Black Lady", { exact: true }).click();
    expect(await saved(page)).toEqual(position);
    await page.getByRole("button", { name: "Continue Euchre", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("Easy");
  });
}

function nearWin() {
  for (let seed = 1; seed < 30; seed++) {
    let session = advanceEuchreOpponents(createEuchreSession(seed, undefined, "jack"));
    for (let n = 0; n < 1000 && !euchreComplete(session); n++) {
      const hand = session.hand, before = session;
      const action = hand.phase === "complete" || hand.phase === "passed_out" ? { type: "next-hand" as const, seed: seed + session.handNumber }
        : hand.phase === "review" ? { type: "next-trick" as const } : chooseEuchreAction(euchrePosition(hand, 2));
      session = advanceEuchreOpponents(transitionEuchreSession(session, action));
      if (euchreMatchPerformance(session)?.won && action.type === "play-card") return { before, action, session };
    }
  }
  throw Error("Expected a winning Euchre game");
}
async function inject(page: Page, session: EuchreSession) {
  await page.addInitScript(({ key, value }) => {
    if (!sessionStorage.getItem("euchre-seeded")) {
      localStorage.setItem(key, JSON.stringify(value));
      sessionStorage.setItem("euchre-seeded", "yes");
    }
  }, { key: euchreSaveKey, value: saveEuchreSession(session, "2026-12-03T12:00:00Z") });
  await openPlay(page);
}
test("Euchre awards real game achievements once and retains the completed game", async ({ page }, info) => {
  const { before, action, session } = nearWin();
  const performance = euchreMatchPerformance(session)!;
  await inject(page, { ...before, matchId: "euchre-win-test" });
  await page.getByRole("button", { name: "Continue Euchre", exact: true }).click();
  const id = action.cardId;
  await page.getByLabel("Your Euchre hand").getByRole("button", { name: `${id.slice(0, -1)} ${id.at(-1)}`, exact: true }).click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  await expect(page.getByRole("region", { name: "Match achievements" })).toContainText(`${performance.stars} / 3 stars`);
  await expect(page.getByRole("region", { name: "New milestone" })).toContainText("First victory");
  await expectProgressionResultLayout(page);
  await expect(page.locator(".app-shell")).not.toHaveClass(/fixed-play-screen/);
  const score = page.getByLabel("Euchre score calculation");
  const review = page.getByRole("button", { name: "Review your decisions", exact: true });
  const newGame = page.getByRole("button", { name: "New game", exact: true });
  expect((await score.boundingBox())!.y + (await score.boundingBox())!.height).toBeLessThanOrEqual((await review.boundingBox())!.y + 1);
  expect((await review.boundingBox())!.y + (await review.boundingBox())!.height).toBeLessThanOrEqual((await newGame.boundingBox())!.y + 1);
  await page.screenshot({ path: info.outputPath("euchre-result.png"), fullPage: true, scale: "css" });
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await picker(page).getByText("Jack of Clubs", { exact: true }).click();
  const records = page.getByRole("region", { name: "Personal records" });
  await expect(records).toContainText("Games completed");
  const prior = await records.textContent();
  await page.getByRole("button", { name: "Continue Euchre", exact: true }).click();
  await expect(page.getByRole("region", { name: "New milestone" })).toHaveCount(0);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await expect(records).toHaveText(prior!);
  await openPlay(page);
  await expect(records).toHaveText(prior!);
});

test("Euchre pacing is configured centrally and guided review remains manual", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("switch", { name: "Automatically advance Euchre tricks" }).click();
  await expect(page.getByRole("switch", { name: "Automatically advance Bridge tricks" })).toHaveAttribute("aria-checked", "false");
  await openPlay(page);
  await page.getByRole("button", { name: "Play Euchre", exact: true }).click();
  await page.getByRole("button", { name: "Order up", exact: true }).click();
  await page.clock.install();
  await play(page);
  await expect(next(page)).toBeVisible();
  await page.clock.runFor(trickReviewDelay + 100);
  await expect(page.getByRole("button", { name: "Play card", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("tab", { name: "Guided", exact: true }).click();
  await page.getByRole("button", { name: "Start guided hand", exact: true }).click();
  if (await page.getByRole("button", { name: "Order up", exact: true }).isVisible()) await page.getByRole("button", { name: "Order up", exact: true }).click();
  if (await page.getByRole("button", { name: "Discard", exact: true }).isVisible()) {
    await page.getByLabel("Your Euchre hand").locator("button.legal").first().click();
    await page.getByRole("button", { name: "Discard", exact: true }).click();
  }
  if (!await next(page).isVisible()) await play(page);
  await page.clock.runFor(trickReviewDelay + 100);
  await expect(next(page)).toBeVisible();
});
