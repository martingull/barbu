import { expectProgressionResultLayout } from "../fixtures/progressionResultLayout";
import { expect, test, type Page } from "@playwright/test";
import { startBrowserHeartsHand, playBrowserHeartsCard } from "../../src/domain/trickTakingHand";
import type { FullHandState, Seat } from "../../src/domain/types";
import type { HeartsHandResult } from "../../src/domain/heartsSession";
import { heartsHandStars } from "../../src/domain/heartsAchievements";
import { addSeatPenalties, emptySeatPenalties } from "../../src/domain/trickTakingScore";
import type { OpponentProfile } from "../../src/domain/opponentProfiles";

const saveKey = "barbu.savedHeartsRun.v1";
const seats: Seat[] = ["Tutor", "Right", "You", "Left"];
const emptyScores = () => ({ Tutor: 0, Right: 0, You: 0, Left: 0 });

function finalDeal(seed = 8, profile: OpponentProfile = "barbu") {
  let hand = startBrowserHeartsHand(seed, profile);
  for (let i = 0; i < 12; i++) hand = playBrowserHeartsCard(hand, hand.legalCardIds[0]);
  const complete = playBrowserHeartsCard(hand, hand.legalCardIds[0]);
  const points = emptyScores();
  for (const trick of complete.completedTricks) points[seats[trick.winnerIndex]] += trick.penalty;
  const shooter = seats.find(seat => points[seat] === 26);
  if (shooter) for (const seat of seats) points[seat] = seat === shooter ? 0 : 26;
  const trigger = seats.find(seat => seat !== "You" && points[seat] > 0)!;
  return { hand, complete, points, trigger, shooter };
}

for (const [profile, difficulty] of [["jack", "Easy"], ["dame", "Medium"], ["barbu", "Hard"]] as const) {
  test(`Hearts ${difficulty} results label the score without altering points`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    const { complete, points } = finalDeal(8, profile);
    await resume(page, complete, emptyScores());
    const achievements = page.getByRole("region", { name: "Hand achievements" });
    await expect(achievements).toContainText(`Your score · ${difficulty}`);
    await expect(achievements).toContainText(`${points.You} pts`);
    await expect(achievements.getByRole("img", { name: `${heartsHandStars(points.You)} of 3 stars` })).toBeVisible();
    await expect(page.getByLabel("Hearts final scorecard")).toContainText(difficulty);
  });
}

async function resume(page: Page, hand: FullHandState, scores: Record<Seat, number>, results: HeartsHandResult[] = []) {
  await page.addInitScript(({ saveKey, saved }) => localStorage.setItem(saveKey, JSON.stringify(saved)), {
    saveKey,
    saved: { version: 1, view: "fullHand", passDirection: "hold", scores, results,
      heartsPassingHand: null, fullHand: hand, heartsPassSelectedCardIds: [], fullHandReviewTrickCount: 0,
      usingBrowserHeartsPass: true, usingBrowserFullHand: true, savedAt: new Date().toISOString() }
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
  await page.getByRole("button", { name: "Continue Hearts", exact: true }).click();
}

for (const width of [320, 360, 820]) {
  test(`Hearts opponent progression persists after a match at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : width === 360 ? 740 : 1180 });
    const { hand, points, trigger } = finalDeal(8, "jack");
    await resume(page, hand, { Tutor: 40, Right: 40, Left: 40, You: 0, [trigger]: 100 - points[trigger] });
    await page.getByLabel("Your Hearts hand").locator(".hand-card.legal").first().click();
    await page.getByRole("button", { name: "Play card", exact: true }).click();
    await expect(page.getByRole("region", { name: "Match achievements" }).getByRole("img", { name: "3 of 3 stars" })).toBeVisible();
    const milestone = page.getByRole("region", { name: "New milestone" });
    await expect(milestone).toContainText("First victory");
    await expect(milestone).toContainText("Jack of Clubs");
    await expect(milestone).toContainText("2 challenges completed");
    await expect(page.getByLabel("Jack's reaction")).toContainText("You won!");
    if (width === 320) await expectProgressionResultLayout(page);
    await page.getByLabel("Hearts full hand", { exact: true }).getByRole("button", { name: "Table", exact: true }).click();
    const picker = page.getByRole("group", { name: "New match opponents" });
    const challenge = page.getByRole("region", { name: "Challenges" });
    await expect(challenge.getByRole("listitem")).toHaveCount(6);
    await expect(challenge.getByRole("listitem").filter({ hasText: "Play a clean hand against Black Lady" })).toHaveAttribute("data-complete", "false");
    await expect(challenge.getByRole("listitem").filter({ hasText: "Finish a match against Jack" })).toHaveAttribute("data-complete", "true");
    await expect(challenge.getByRole("listitem").filter({ hasText: "Win a match against Jack" })).toHaveAttribute("data-complete", "true");
    await expect(challenge).toContainText("2/6");
    await expect(picker.getByLabel("Jack of Clubs progress")).toContainText("Beaten");
    await expect(picker.getByLabel("Jack of Clubs progress").getByRole("img", { name: "Best match: 3 of 3 stars" })).toBeVisible();
    await expect(picker.getByLabel("Barbu progress")).toContainText("Not played");
    await picker.getByText("Jack of Clubs", { exact: true }).click();
    const records = page.getByRole("region", { name: "Personal records" });
    await expect(records).toContainText("Jack of Clubs");
    await expect(records.locator("dl > div").filter({ hasText: "Matches completed" })).toContainText("1");
    await expect(records.locator("dl > div").filter({ hasText: "First places" })).toContainText("1");
    await expect(records.locator("dl > div").filter({ hasText: "Best winning score" })).toContainText(`${points.You} pts`);
    await page.screenshot({ path: info.outputPath(`hearts-progress-${width}.png`), fullPage: true, scale: "css" });
    await picker.getByText("Black Lady", { exact: true }).click();
    await expect(records).toContainText("No completed matches yet.");
    await page.reload();
    await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await expect(picker.getByLabel("Jack of Clubs progress")).toContainText("Beaten");
    await picker.getByText("Jack of Clubs", { exact: true }).click();
    await expect(records.locator("dl > div").filter({ hasText: "Matches completed" })).toContainText("1");
    // Reloading the injected old match must not award another milestone.
    await page.getByRole("button", { name: "Continue Hearts", exact: true }).click();
    await page.getByLabel("Your Hearts hand").locator(".hand-card.legal").first().click();
    await page.getByRole("button", { name: "Play card", exact: true }).click();
    await expect(milestone).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Challenge complete" })).toHaveCount(0);
  });
}

test("a first completed Jack match earns its challenge even without a victory", async ({ page }) => {
  const { hand, points } = finalDeal(8, "jack");
  await resume(page, hand, { You: 100 - points.You, Tutor: 0, Left: 40, Right: 40 });
  await page.getByLabel("Your Hearts hand").locator(".hand-card.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  await expect(page.getByRole("region", { name: "Challenge complete" })).toContainText("Finish a match against Jack");
  await expect(page.getByRole("region", { name: "New milestone" })).toHaveCount(0);
  await page.getByLabel("Hearts full hand", { exact: true }).getByRole("button", { name: "Table", exact: true }).click();
  const challenge = page.getByRole("region", { name: "Challenges" });
  await expect(challenge.getByRole("listitem").filter({ hasText: "Finish a match against Jack" })).toHaveAttribute("data-complete", "true");
  await expect(challenge.getByRole("listitem").filter({ hasText: "Win a match against Jack" })).toHaveAttribute("data-complete", "false");
  await expect(challenge).toContainText("1/6");
});

test("Hearts celebrates a better winning score against the same persona", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const { hand, points, trigger } = finalDeal(8, "dame");
  await page.addInitScript(previousScore => localStorage.setItem("barbu.matchRecords.hearts.v1", JSON.stringify([
    { id: "previous-dame-win", profile: "dame", stars: 3, score: previousScore, won: true, highlights: {} }
  ])), points.You + 10);
  await resume(page, hand, { You: 0, Tutor: 40, Right: 40, Left: 40, [trigger]: 100 - points[trigger] });
  await page.getByLabel("Your Hearts hand").locator(".hand-card.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  const milestone = page.getByRole("region", { name: "New milestone" });
  await expect(milestone).toContainText("New personal best");
  await expect(milestone).toContainText(`${points.You} ${points.You === 1 ? "point" : "points"}, down from ${points.You + 10} points against Black Lady`);
  await expect(page.getByLabel("Lady's reaction")).toContainText("A fine result");
  await milestone.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("hearts-personal-best.png"), scale: "css" });
});

for (const width of [320, 360, 820]) {
  test(`Hearts match achievements show three stars and verified hand highlights at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : width === 360 ? 740 : 1180 });
    const { complete, points } = finalDeal();
    const results: HeartsHandResult[] = [
      { handNumber: 1, seatPenalties: { You: 0, Tutor: 13, Left: 8, Right: 5 }, playerTricks: 0 },
      { handNumber: 2, seatPenalties: { You: 0, Tutor: 13, Left: 8, Right: 5 }, playerTricks: 4 },
      { handNumber: 3, seatPenalties: { You: 0, Tutor: 26, Left: 26, Right: 26 }, moonShooter: "You", playerTricks: 8 },
      { handNumber: 4, seatPenalties: { You: 26, Tutor: 0, Left: 26, Right: 26 }, moonShooter: "Tutor", playerTricks: 0 },
      { handNumber: 5, seatPenalties: { You: 1, Tutor: 7, Left: 0, Right: 18 }, playerTricks: 2, moonDefended: true },
      { handNumber: 6, seatPenalties: { You: 2, Tutor: 7, Left: 0, Right: 17 }, playerTricks: 3 }
    ];
    const scores = results.reduce((total, result) => addSeatPenalties(total, result.seatPenalties), emptySeatPenalties());
    await resume(page, complete, scores, results);
    const achievements = page.getByRole("region", { name: "Match achievements" });
    await expect(achievements.getByRole("img", { name: "3 of 3 stars" })).toBeVisible();
    await expect(achievements).toContainText(`${scores.You + points.You} pts`);
    await expect(achievements).toContainText("Your score · Hard");
    await expect(page.getByLabel("Hearts final scorecard")).toContainText("Hard");
    await expect(achievements.getByLabel("Star goals")).toContainText("7 hands");
    const highlights = achievements.getByLabel("Earned highlights").getByRole("listitem");
    await expect(highlights.filter({ hasText: "Untouchable" })).toContainText("1 hand");
    await expect(highlights.filter({ hasText: "Moonshot" })).toContainText("1 hand");
    await expect(highlights.filter({ hasText: "Clean hand" })).toContainText("2 hands");
    await expect(highlights.filter({ hasText: "Moon defender" })).toBeVisible();
    await expect(highlights.filter({ hasText: "King of Hearts" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await achievements.evaluate(element => element.scrollIntoView({ block: "center" }));
    await expect(achievements).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath(`hearts-achievements-${width}.png`), scale: "css" });
    await page.getByRole("button", { name: "New match", exact: true }).click();
    await expect(achievements).toHaveCount(0);
  });
}

for (const target of [99, 100, 101]) {
  test(`Hearts settles an opponent at ${target} after the final card`, async ({ page }, info) => {
    const { hand, points, trigger } = finalDeal();
    const scores = { Tutor: 30, Right: 40, You: 0, Left: 50, [trigger]: target - points[trigger] };
    await resume(page, hand, scores);
    await expect(page.getByRole("button", { name: "New match", exact: true })).toHaveCount(0);
    await page.getByLabel("Your Hearts hand").locator(".hand-card.legal").first().click();
    await page.getByRole("button", { name: "Play card", exact: true }).click();
    if (target < 100) {
      await expect(page.getByRole("region", { name: "Match achievements" })).toHaveCount(0);
      await expect(page.getByRole("region", { name: "Hand achievements" }).getByRole("img", { name: `${heartsHandStars(points.You)} of 3 stars` })).toBeVisible();
      await expect(page.getByRole("button", { name: "Next hand", exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "New match", exact: true })).toHaveCount(0);
      return;
    }
    await expect(page.getByRole("heading", { name: "You won Hearts", exact: true })).toBeVisible();
    await expect(page.getByRole("status", { name: "Hearts match complete", exact: true })).toBeVisible();
    await expect(page.getByLabel("Hearts result summary")).toContainText(`reached ${target} points`);
    await expect(page.getByLabel("Hearts result summary")).toContainText(`You win with ${points.You}`);
    await expect(page.getByRole("button", { name: "Next hand", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Replay", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "New match", exact: true })).toBeVisible();
    await expect(page.getByLabel("Hearts match summary")).toContainText(`Hand 1: ${points.You}`);
    await expect.poll(() => page.evaluate(key => localStorage.getItem(key), saveKey)).toBeNull();
    await page.screenshot({ path: info.outputPath(`hearts-match-${target}.png`), fullPage: true });
    await page.getByRole("button", { name: "New match", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Pass cards", exact: true })).toBeVisible();
    await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).scores, saveKey)).toEqual(emptyScores());
  });
}

test("Hearts completed-match resume shows the final winner immediately", async ({ page }) => {
  const { complete, points, trigger } = finalDeal();
  await resume(page, complete, { Tutor: 30, Right: 40, You: 0, Left: 50, [trigger]: 100 - points[trigger] });
  await expect(page.getByRole("heading", { name: "You won Hearts", exact: true })).toBeVisible();
  await expect(page.getByLabel("Hearts result summary")).toContainText("reached 100 points");
  await expect(page.getByRole("button", { name: "Replay", exact: true })).toHaveCount(0);
  await expect.poll(() => page.evaluate(key => localStorage.getItem(key), saveKey)).toBeNull();
});

test("Hearts identifies the low-score winner when You reach 100", async ({ page }) => {
  const { complete, points } = finalDeal();
  await resume(page, complete, { Tutor: 0, Right: 30, You: 100 - points.You, Left: 40 });
  await expect(page.getByRole("heading", { name: "You finished 4th", exact: true })).toBeVisible();
  await expect(page.getByLabel("Hearts result summary")).toContainText(`You reached 100 points. North wins with ${points.Tutor}`);
  await expect(page.getByRole("button", { name: "New match", exact: true })).toBeVisible();
});

test("Hearts reports tied winners consistently at the match boundary", async ({ page }) => {
  const { complete, points } = finalDeal();
  await resume(page, complete, { Tutor: 30 - points.Tutor, Right: 100 - points.Right, You: 30 - points.You, Left: 40 });
  await expect(page.getByRole("heading", { name: "You tied the match", exact: true })).toBeVisible();
  await expect(page.getByLabel("Hearts result summary")).toContainText("You and North tie with 30");
  await expect(page.getByLabel("Hearts match summary")).toContainText("South and North");
});

test("Hearts applies shooting the moon before checking the match target", async ({ page }) => {
  let deal = finalDeal();
  for (let seed = 0; seed < 256 && !deal.shooter; seed++) deal = finalDeal(seed);
  expect(deal.shooter, "A deterministic moon deal must be available").toBeDefined();
  const scores = emptyScores();
  for (const seat of seats) scores[seat] = seat === "You" ? 0 : 74;
  await resume(page, deal.complete, scores);
  await expect(page.getByRole("button", { name: "New match", exact: true })).toBeVisible();
  await expect(page.getByLabel("Hearts result summary")).toContainText("shot the moon");
  await expect(page.getByLabel("Hearts result summary")).toContainText("reached 100 points");
});

for (const viewport of [
  { width: 320, height: 568 },
  { width: 414, height: 736 },
  { width: 820, height: 1180 },
  { width: 1280, height: 800 }
]) {
  for (const matchComplete of [false, true]) {
    test(`Hearts ${matchComplete ? "match" : "hand"} results scroll at ${viewport.width}x${viewport.height}`, async ({ page }, info) => {
      await page.setViewportSize(viewport);
      const { complete, points, trigger } = finalDeal();
      const scores = emptyScores();
      if (matchComplete) scores[trigger] = 100 - points[trigger];
      await resume(page, complete, scores);
      const actions = page.locator(".compact-result .action-row");
      const lastContent = matchComplete
        ? page.getByLabel("Hearts match summary")
        : page.getByLabel("This hand breakdown");
      await expect(page.getByLabel("Barbu's reaction")).toBeVisible();
      await expect(page.getByLabel("Barbu's reaction").getByRole("img", { name: "Barbu" })).toBeVisible();
      await lastContent.evaluate(element => element.scrollIntoView({ block: "center" }));
      await expect(lastContent).toBeInViewport({ ratio: 1 });
      await actions.scrollIntoViewIfNeeded();
      const contentBox = await lastContent.boundingBox();
      const actionBox = await actions.boundingBox();
      expect(contentBox!.y + contentBox!.height).toBeLessThanOrEqual(actionBox!.y);
      await expect(actions).toBeInViewport({ ratio: 1 });
      await page.screenshot({ path: info.outputPath("scorecard-scrolled.png") });
      await page.getByRole("button", { name: matchComplete ? "New match" : "Next hand", exact: true }).click();
      await expect(page.getByLabel("Your Hearts passing hand")).toBeVisible();
    });
  }
}
