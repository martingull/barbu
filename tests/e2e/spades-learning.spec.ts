import { expect, test, type Page } from "@playwright/test";
import { startGuidedHand } from "../fixtures/startGuidedHand";
import { formatCardText } from "../../src/presentation/cardDisplay";
import { createSpadesSession, transitionSpadesSession } from "../../src/domain/spadesSession";
import { spadesCompletedReview } from "../../src/domain/spadesDecisionReview";
import { spadesHandRecommendation } from "../../src/features/spades/spadesGuidance";
import { saveSpadesSession } from "../../src/persistence/spadesSave";
import { spadesChoiceSteps } from "../../src/lessons/spades/choices";
import { spadesDef } from "../../src/games/spades";

const saveKey = "barbu.savedSpadesRun.v1";
async function learn(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Open Spades", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
}
for (const size of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`guided Spades bids and completes without moving the board at ${size.width}x${size.height}`, async ({ page }, info) => {
    test.setTimeout(60_000);
    await page.setViewportSize(size);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    const saved = JSON.stringify(saveSpadesSession(createSpadesSession(8), "2026-10-29"));
    await page.addInitScript(({ key, saved }) => {
      localStorage.setItem(key, saved);
      localStorage.setItem("barbu.practiceSeed.v1", "8");
    }, { key: saveKey, saved });
    await learn(page);
    await startGuidedHand(page);
    const hand = page.getByLabel("Your Spades hand", { exact: true });
    const board = page.locator(".play-board-region");
    const panel = page.getByLabel("Spades hand decision", { exact: true });
    const guidance = page.getByRole("region", { name: "Turn guidance", exact: true });
    await expect(hand.getByRole("button")).toHaveCount(13);
    const opening = await hand.getByRole("button").evaluateAll(cards => cards.map(card => card.getAttribute("aria-label")));
    const baseline = (await board.boundingBox())!;
    async function fits() {
      const box = (await board.boundingBox())!;
      expect(Math.abs(box.height - baseline.height)).toBeLessThanOrEqual(1);
      expect(Math.abs(box.y - baseline.y)).toBeLessThanOrEqual(1);
      const feedback = (await guidance.boundingBox())!;
      expect(feedback.y).toBeGreaterThanOrEqual(box.y + box.height);
      const actions = (await panel.locator(".action-row").boundingBox())!;
      expect(actions.y + actions.height).toBeLessThanOrEqual(size.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect(panel.getByRole("checkbox")).toHaveCount(0);
    }
    await fits();
    await page.screenshot({ path: info.outputPath("spades-guided-deal.png") });
    await page.getByRole("button", { name: "Adjust bid", exact: true }).click();
    await expect(page.getByRole("button", { name: "Decrease You bid", exact: true })).toBeInViewport({ ratio: 1 });
    await fits();
    // Test nil in one full hand and normal bidding in the others.
    if (size.width === 360) {
      while (await page.getByRole("button", { name: "Decrease You bid", exact: true }).isEnabled()) {
        await page.getByRole("button", { name: "Decrease You bid", exact: true }).click();
      }
      await expect(page.getByLabel("Current hand")).toContainText("Nil");
    } else {
      await page.getByRole("button", { name: "Increase You bid", exact: true }).click();
    }
    await page.screenshot({ path: info.outputPath("spades-guided-bid.png") });
    await page.getByRole("button", { name: "Show cards", exact: true }).click();
    expect(await hand.getByRole("button").evaluateAll(cards => cards.map(card => card.getAttribute("aria-label")))).toEqual(opening);
    await page.getByRole("button", { name: "Start hand", exact: true }).click();
    await expect(page.getByRole("button", { name: "Adjust bid", exact: true })).toHaveCount(0);
    for (let trick = 0; trick < 13; trick++) {
      await expect(guidance).toContainText("Rule:");
      await expect(guidance).toContainText("Tactic:");
      await fits();
      const selected = hand.locator(".legal").first();
      const label = (await selected.getAttribute("aria-label"))!;
      await selected.click();
      await expect(guidance.locator(".explanation")).toContainText(formatCardText(label.replace(" ", "")));
      await fits();
      if (trick === 3) await page.screenshot({ path: info.outputPath("spades-selected-guidance.png") });
      await page.getByRole("button", { name: "Play card", exact: true }).click();
      if (trick < 12) {
        await expect(page.getByLabel("Trick winner explained")).toContainText("highest");
        await expect(guidance).toContainText(/bid tricks|bid \d+ (covered|reached)/);
        await expect(guidance).toContainText(/leads? next/);
        await fits();
        if (trick === 0 || trick === 6) await page.screenshot({ path: info.outputPath(`spades-guided-trick-${trick}.png`) });
        await page.getByRole("button", { name: "Next trick", exact: true }).click();
      }
    }
    await expect(page.getByRole("heading", { name: "Guided hand complete", exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your bid in review", exact: true })).toContainText("Hand estimate");
    await expect(page.getByRole("button", { name: "Next guided hand", exact: true })).toBeVisible();
    await expect(page.getByLabel("North + South scoring", { exact: true })).toContainText("Hand total");
    if (size.width === 360) await expect(page.getByLabel("North + South scoring", { exact: true })).toContainText("South nil");
    const recap = page.getByRole("region", { name: "Your hand in review", exact: true });
    await recap.locator("summary").first().click();
    await expect(recap.locator("details[open] img")).toHaveCount(4);
    await expect(page.locator(".table-play-panel .action-row button")).toHaveText(["Replay", "Next guided hand"]);
    await expect(page.getByRole("button", { name: "Next hand", exact: true })).toHaveCount(0);
    const suggested = page.getByRole("region", { name: "Suggested next lesson", exact: true });
    await expect(suggested).toContainText("From this hand");
    await page.screenshot({ path: info.outputPath("spades-guided-result.png"), fullPage: true });
    if (size.width === 320) {
      await page.getByRole("button", { name: "Replay", exact: true }).click();
      expect(await hand.getByRole("button").evaluateAll(cards => cards.map(card => card.getAttribute("aria-label")))).toEqual(opening);
      await expect(page.getByRole("button", { name: "Adjust bid", exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Table", exact: true }).first().click();
    } else if (size.width === 360) {
      await page.getByRole("button", { name: "Play without guidance", exact: true }).click();
      await expect(page.getByRole("button", { name: "Continue Spades", exact: true })).toBeVisible();
    } else {
      const lesson = await suggested.getByRole("button").textContent();
      await suggested.getByRole("button").click();
      await expect(page.getByRole("button", { name: lesson === "Practise Save your trump" ? "Play card" : "Check answer", exact: true })).toBeVisible();
      expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBeNull();
      await page.getByRole("button", { name: "Table", exact: true }).first().click();
    }
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    await expect(page.getByLabel("Spades course progress")).toContainText(`0 / ${spadesDef.learnSteps.length} complete`);
    expect(await page.evaluate(key => localStorage.getItem(key), saveKey)).toBe(saved);
    expect(errors).toEqual([]);
  });
}

for (const size of [{ width: 320, height: 568 }, { width: 820, height: 1180 }]) {
  test(`independent Spades review connects locked bids and actual tricks to Learn at ${size.width}px`, async ({ page }, info) => {
    await page.setViewportSize(size);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    let session = { ...createSpadesSession(8), bags: { playerSide: 9, opponentSide: 2 }, scores: { playerSide: 120, opponentSide: 80 } };
    if (size.width === 320) session = transitionSpadesSession(session, { type: "set-bid", bid: 0 });
    session = transitionSpadesSession(session, { type: "start-play" });
    while (session.fullHand.status !== "complete") {
      session = transitionSpadesSession(session, { type: "play-card", cardId: session.fullHand.legalCardIds[0] });
      session = transitionSpadesSession(session, { type: "next-trick" });
    }
    const saved = JSON.stringify(saveSpadesSession(session, "2026-12-02"));
    const topic = spadesHandRecommendation(session.fullHand.completedTricks, session.bids, spadesCompletedReview(session)).action;
    const lesson = spadesDef.learnSteps.find(step => step.action === topic)!;
    await page.addInitScript(({ key, saved }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, saved);
    }, { key: saveKey, saved });
    await learn(page);
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await page.getByRole("button", { name: "Continue Spades", exact: true }).click();
    const before = await page.evaluate(key => localStorage.getItem(key), saveKey);
    const button = page.getByRole("button", { name: "Review your decisions", exact: true });
    const recap = page.getByRole("region", { name: "Your hand in review", exact: true });
    const bid = page.getByRole("region", { name: "Your bid in review", exact: true });
    await expect(recap).toHaveCount(0);
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await button.click();
    await expect(page.getByRole("button", { name: "Hide decision review", exact: true })).toHaveAttribute("aria-expanded", "true");
    await expect(bid).toContainText(`Locked bid: ${session.bids.You === 0 ? "Nil" : session.bids.You}`);
    await bid.getByText("See your starting cards", { exact: true }).click();
    await expect(bid.getByLabel("Spades bid estimate")).toContainText("Supported kings");
    await expect(recap).toBeVisible();
    await recap.locator("summary").first().click();
    await expect(recap.locator("details[open] img")).toHaveCount(4);
    const scoring = page.getByLabel("North + South scoring", { exact: true });
    await expect(scoring).toContainText("Bags at start");
    if (size.width === 320) await expect(scoring).toContainText("South nil");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath("spades-independent-review.png"), fullPage: true, scale: "css" });
    await page.getByRole("button", { name: "Hide decision review", exact: true }).click();
    await expect(recap).toHaveCount(0);
    await expect(bid).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Suggested next lesson", exact: true })).toHaveCount(0);
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await button.click();
    await page.getByRole("button", { name: `Practise ${lesson.title}`, exact: true }).click();
    await expect(page.getByRole("button", { name: topic === "save-trump" ? "Play card" : "Check answer", exact: true })).toBeVisible();
    expect(await page.evaluate(key => localStorage.getItem(key), saveKey)).toBe(before);
    expect(await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBeNull();
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await page.getByRole("button", { name: "Continue Spades", exact: true }).click();
    await expect(button).toBeVisible();
    await page.getByRole("button", { name: "Next hand", exact: true }).click();
    await expect(page.getByRole("button", { name: "Start hand", exact: true })).toBeVisible();
    await expect(button).toHaveCount(0);
    const next = JSON.parse((await page.evaluate(key => localStorage.getItem(key), saveKey))!);
    expect(next.results).toHaveLength(1);
    expect(errors).toEqual([]);
  });
}

test("Spades bidding uses full hands, bounded follow-ups and locked numeric answers", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await learn(page);
  await page.getByRole("button", { name: "Try cards: Bid books", exact: true }).click();
  const steps = spadesChoiceSteps("bid");
  const hand = page.getByLabel("Your Spades bidding exercise hand", { exact: true });
  await expect(hand.locator("img")).toHaveCount(13);
  const before = await hand.innerHTML();
  await expect(page.getByLabel("Spades exercise choices")).toContainText("Worked example");
  await page.getByRole("button", { name: "Nil (0)", exact: true }).click();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  expect(await hand.innerHTML()).toBe(before);
  await expect(page.getByRole("button", { name: "Nil (0)", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Try another example", exact: true }).click();
  await expect(page.getByLabel("Spades exercise choices")).toContainText("Another example");
  const choices = [steps[0].followUp!, steps[1], steps[2]];
  for (let i = 0; i < choices.length; i++) {
    const step = choices[i];
    const choice = step.options.find(option => option.id === step.correct)!;
    await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeInViewport({ ratio: 1 });
    if (i === 1) await expect(page.getByLabel("Spades exercise choices")).toContainText("With guidance");
    if (i === 2) await expect(page.getByLabel("Spades exercise choices")).toContainText("Your turn");
    await page.getByRole("group", { name: "Spades answer choices", exact: true }).getByRole("button", { name: choice.label, exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await expect(page.getByLabel("Spades bid estimate")).toBeVisible();
    if (i === 1) await page.screenshot({ path: info.outputPath("spades-lesson-feedback.png") });
    await page.getByRole("button", { name: i === 2 ? "Finish topic" : "Next decision", exact: true }).click();
  }
  const progress = await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1")!));
  expect(progress).toEqual({ "spades-books": true });
  const evidence = await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.learningEvidence.v1")!));
  expect(evidence.skills["spades-books"]).toMatchObject({ total: 4, correct: 3, attempts: 1 });
  await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toBeVisible();
  await expect(page.getByLabel("Personalised review", { exact: true })).toContainText("3 decisions");
});
