import { expect, test, type Page } from "@playwright/test";
import { createHeartsSession, transitionHeartsSession, type HeartsSession } from "../../src/domain/heartsSession";
import { heartsTrickFeedback } from "../../src/features/hearts/heartsPresentation";
import { heartsSaveKey, saveHeartsSession } from "../../src/persistence/heartsSave";
import { trickReviewDelay } from "../../src/presentation/trickPlayback";
import { expectTrickReviewLayout } from "../fixtures/trickReviewLayout";

const pace = (page: Page) => page.getByRole("switch", { name: "Automatically continue tricks" });
const next = (page: Page) => page.getByRole("button", { name: "Next trick", exact: true });
const table = (page: Page) => page.getByLabel("Hearts hand table", { exact: true });
const saved = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), heartsSaveKey);

async function openHearts(page: Page) {
  await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
}

async function checkPace(page: Page, enabled: boolean, toggle = false) {
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(pace(page)).toHaveAttribute("aria-checked", String(enabled));
  if (toggle) await pace(page).click();
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await openHearts(page);
}

function dealtHearts(seed = 8) {
  let session = createHeartsSession(seed);
  for (const card of session.fullHand.playerHand.slice(0, 3)) {
    session = transitionHeartsSession(session, { type: "select-pass", cardId: card.id });
  }
  return transitionHeartsSession(session, { type: "pass" });
}

async function prepare(page: Page, session = dealtHearts()) {
  await page.addInitScript(({ key, value }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
  }, { key: heartsSaveKey, value: saveHeartsSession(session, "2026-12-03") });
  await page.goto("/");
  await openHearts(page);
}

function longHeartsReview(): { session: HeartsSession; cardId: string; message: string } {
  for (let seed = 0; seed < 80; seed++) {
    let session = dealtHearts(seed);
    while (session.fullHand.status !== "complete") {
      const cardId = session.fullHand.legalCardIds[0];
      const played = transitionHeartsSession(session, { type: "play-card", cardId });
      const trick = played.fullHand.completedTricks.at(-1);
      if (trick && played.fullHandReviewTrickCount) {
        const message = heartsTrickFeedback(trick, played.fullHand);
        if (message.length > 135) return { session, cardId, message };
      }
      session = transitionHeartsSession(played, { type: "next-trick" });
    }
  }
  throw Error("Expected a deterministic long Hearts review");
}

async function playCard(page: Page) {
  await page.getByLabel("Your Hearts hand", { exact: true }).locator("button.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  await expect(next(page)).toBeVisible();
}

for (const width of [320, 360]) {
  test(`long Hearts feedback does not move the table at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 740 });
    const { session, cardId, message } = longHeartsReview();
    await prepare(page, session);
    await page.getByRole("button", { name: "Continue Hearts", exact: true }).click();
    const initial = await table(page).boundingBox();
    const feedback = page.getByRole("region", { name: "Turn feedback" });
    const feedbackHeight = (await feedback.boundingBox())!.height;
    const card = session.fullHand.playerHand.find(card => card.id === cardId)!;
    await page.getByLabel("Your Hearts hand", { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
    await page.getByRole("button", { name: "Play card", exact: true }).click();
    await expect(feedback).toContainText(message);
    const lines = await feedback.locator(".outcome").evaluate(element => {
      const style = getComputedStyle(element);
      return (element.getBoundingClientRect().height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)) / parseFloat(style.lineHeight);
    });
    expect(lines).toBeGreaterThan(2.5);
    expect((await feedback.boundingBox())!.height).toBeCloseTo(feedbackHeight, 0);
    const reviewBounds = (await table(page).boundingBox())!;
    expect(reviewBounds.y).toBeCloseTo(initial!.y, 0);
    expect(reviewBounds.height).toBeCloseTo(initial!.height, 0);
    await expect(next(page)).toBeInViewport({ ratio: 1 });
    await page.waitForTimeout(450);
    await page.screenshot({ path: info.outputPath(`hearts-long-feedback-${width}.png`), scale: "css" });
    await next(page).click();
    const after = (await table(page).boundingBox())!;
    expect(after.y).toBeCloseTo(initial!.y, 0);
    expect(after.height).toBeCloseTo(initial!.height, 0);
  });
}

for (const width of [320, 360, 820]) {
  test(`Hearts card arrivals and winner remain readable at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 820 ? 1180 : width === 320 ? 568 : 740 });
    await prepare(page);
    await checkPace(page, false);
    await page.getByRole("button", { name: "Continue Hearts", exact: true }).click();
    const bounds = await table(page).boundingBox();
    await playCard(page);
    await expect(table(page).locator(".table-card")).toHaveCount(4);
    await expect(table(page).locator(".table-card.winning")).toHaveCount(1);
    await expect(table(page).locator(".table-card").first()).toHaveCSS("animation-duration", "0.22s");
    await page.waitForTimeout(450);
    await expectTrickReviewLayout(table(page));
    await expect(page.getByLabel("Your remaining Hearts hand").locator(".hand-card")).toHaveCount(12);
    await expect(next(page)).toBeInViewport({ ratio: 1 });
    await expect(pace(page)).toHaveCount(0);
    await expect(page.locator(".table-play-panel .action-row > button")).toHaveCount(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await table(page).boundingBox())!.height).toBeCloseTo(bounds!.height, 0);
    await page.screenshot({ path: info.outputPath(`hearts-paced-${width}.png`), scale: "css" });
  });
}

test("the Hearts board keeps its dimensions until the hand is scored", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await prepare(page);
  await page.getByRole("button", { name: "Continue Hearts", exact: true }).click();
  const before = (await table(page).boundingBox())!;
  async function unchanged() {
    const bounds = (await table(page).boundingBox())!;
    expect(bounds.y).toBeCloseTo(before.y, 0);
    expect(bounds.height).toBeCloseTo(before.height, 0);
    expect(bounds.width).toBeCloseTo(before.width, 0);
  }
  for (let trick = 0; trick < 12; trick++) {
    await playCard(page);
    await unchanged();
    await next(page).click();
    await unchanged();
  }
  await page.getByLabel("Your Hearts hand", { exact: true }).locator("button.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  await expect(page.getByLabel("This hand breakdown")).toBeVisible();
});

test("automatic pace pauses, persists, and only advances the current review", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await prepare(page);
  await checkPace(page, false, true);
  await page.getByRole("button", { name: "Continue Hearts", exact: true }).click();
  await page.clock.install();
  await playCard(page);
  await expect(table(page).locator(".table-card").first()).toHaveCSS("animation-name", "none");
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await page.clock.runFor(trickReviewDelay + 100);
  await expect(next(page)).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow")));
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  const before = await saved(page);
  await page.clock.runFor(trickReviewDelay + 100);
  expect(await saved(page)).toEqual(before);
  await checkPace(page, true, true);
  await page.getByRole("button", { name: "Continue Hearts", exact: true }).click();
  await page.clock.runFor(trickReviewDelay + 100);
  await expect(next(page)).toBeVisible();
  expect((await saved(page)).fullHandReviewTrickCount).toBe(1);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await checkPace(page, false, true);
  await page.getByRole("button", { name: "Continue Hearts", exact: true }).click();
  await expect(pace(page)).toHaveCount(0);
  await page.clock.runFor(trickReviewDelay + 100);
  await expect(page.getByRole("button", { name: "Play card", exact: true })).toBeVisible();
  expect((await saved(page)).fullHandReviewTrickCount).toBe(0);
  expect((await saved(page)).fullHand).toEqual(before.fullHand);
  await playCard(page);
  await next(page).click();
  const manuallyAdvanced = await saved(page);
  await page.clock.runFor(trickReviewDelay + 100);
  expect(await saved(page)).toEqual(manuallyAdvanced);
  await page.reload();
  await openHearts(page);
  await checkPace(page, true);
});

test("guided Hearts stays manual even when independent play is automatic", async ({ page }) => {
  await prepare(page);
  await checkPace(page, false, true);
  await page.getByRole("tab", { name: "Guided", exact: true }).click();
  await page.getByRole("button", { name: "Start guided hand", exact: true }).click();
  const passes = page.getByLabel("Your Hearts passing hand").getByRole("button");
  for (let i = 0; i < 3; i++) await passes.nth(i).click();
  await page.getByRole("button", { name: "Pass cards", exact: true }).click();
  await page.clock.install();
  await playCard(page);
  await page.clock.runFor(trickReviewDelay + 100);
  await expect(next(page)).toBeVisible();
  await expect(pace(page)).toHaveCount(0);
});
