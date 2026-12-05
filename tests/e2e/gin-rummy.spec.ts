import { expect, test, type Page } from "@playwright/test";
import { startGuidedHand } from "../fixtures/startGuidedHand";
import { createGinSession, ginComplete, transitionGinSession, type GinSession } from "../../src/domain/ginRummySession";
import { advanceGinOpponent, chooseGinAction, ginObservation } from "../../src/domain/ginRummyPolicy";
import { ginSaveKey, restoreGinSession, saveGinSession } from "../../src/persistence/ginRummySave";
import { ginExercises, ginLearningSteps, ginCourseLearningSteps, ginHasInteractiveExample, ginExerciseAnswer, ginExerciseChoices, ginSelectsCard, ginFeedbackBreakdown } from "../../src/lessons/gin-rummy/exercises";
import { ginRummyDef } from "../../src/games/ginRummy";

const lessonCount = ginRummyDef.learnSteps.length;

async function saved(page: Page) {
  return restoreGinSession(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), ginSaveKey));
}
async function seed(page: Page, session = createGinSession(1)) {
  await page.goto("/");
  await page.evaluate(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)),
    { key: ginSaveKey, value: saveGinSession(session, new Date().toISOString()) });
  await page.reload();
  await page.getByRole("button", { name: "Continue Gin Rummy", exact: true }).click();
}
async function move(page: Page, session: GinSession) {
  const action = chooseGinAction(ginObservation(session));
  if (action.type === "pass") await page.getByRole("button", { name: "Pass upcard", exact: true }).click();
  else if (action.type === "draw") await page.getByRole("button", { name: action.source === "stock" ? "Draw stock" : "Take upcard", exact: true }).last().click();
  else if (action.type === "discard") {
    const card = session.hand.hands[0].find(card => card.id === action.cardId)!;
    await page.getByLabel("Your Gin Rummy hand", { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
    await page.getByRole("button", { name: action.knock ? /^(Knock|Go gin)$/ : "Discard", exact: true }).click();
  }
}

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 1280, height: 800 }]) {
  test(`Gin play fits ${viewport.width}x${viewport.height} and restores the hand`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await seed(page);
    const hand = page.getByLabel("Your Gin Rummy hand", { exact: true });
    await expect(hand.getByRole("button")).toHaveCount(10);
    const board = page.locator(".gin-table");
    const back = board.locator(".stock-back img");
    await expect(back).toHaveAttribute("src", "/cards/barbu-back.webp");
    await expect(back).toHaveAttribute("alt", "");
    await expect.poll(() => back.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBe(500);
    const stockBox = (await board.locator(".stock-back").boundingBox())!;
    const upcardBox = (await board.locator(".upcard").boundingBox())!;
    expect(stockBox.width).toBeGreaterThanOrEqual(viewport.height >= 740 ? 64 : 45);
    expect(stockBox.width).toBeLessThanOrEqual(72);
    expect(Math.abs(stockBox.width - upcardBox.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(stockBox.height / stockBox.width - 726 / 500)).toBeLessThan(0.01);
    const original = (await board.boundingBox())!;
    const takeUpcard = page.getByLabel("Gin turn actions").getByRole("button", { name: "Take upcard", exact: true });
    await expect(takeUpcard).toBeEnabled();
    await expect(takeUpcard).toBeInViewport();
    await page.screenshot({ path: info.outputPath("gin-opening-actions.png"), fullPage: true });
    await takeUpcard.click();
    await expect(hand.getByRole("button")).toHaveCount(11);
    const picked = (await saved(page)).hand.blockedDiscard;
    const pickedCard = (await saved(page)).hand.hands[0].find(card => card.id === picked)!;
    await hand.getByRole("button", { name: `${pickedCard.rank} ${pickedCard.suit}`, exact: true }).click();
    await expect(page.getByRole("button", { name: "Discard", exact: true })).toBeDisabled();
    await hand.locator("button.legal").first().click();
    await expect(page.getByRole("button", { name: "Discard", exact: true })).toBeEnabled();
    const after = (await board.boundingBox())!;
    expect((await board.locator(".stock-back").boundingBox())!.width).toBeCloseTo(stockBox.width, 1);
    expect(Math.abs(original.height - after.height)).toBeLessThanOrEqual(1);
    const handBox = (await hand.boundingBox())!;
    expect(handBox.y - (after.y + after.height)).toBeGreaterThanOrEqual(8);
    const opponent = (await board.locator(".opponent").boundingBox())!;
    const message = (await board.locator(".last-action").boundingBox())!;
    expect(opponent.y - after.y).toBeGreaterThanOrEqual(6);
    expect(after.y + after.height - message.y - message.height).toBeGreaterThanOrEqual(6);
    const controls = (await page.locator(".action-row").boundingBox())!;
    expect(controls.y + controls.height).toBeLessThanOrEqual(viewport.height);
    for (const label of ["Discard", "Knock"]) await expect(page.getByRole("button", { name: label, exact: true })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect.poll(() => page.locator("img").evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    await page.screenshot({ path: info.outputPath("gin-discard.png"), fullPage: true });
    const before = await saved(page);
    await page.reload();
    await page.getByRole("button", { name: "Continue Gin Rummy", exact: true }).click();
    expect((await saved(page)).hand).toEqual(before.hand);
    await move(page, await saved(page));
    await expect(hand.getByRole("button")).toHaveCount(10);
    await expect(board.locator(".last-action")).toHaveText(/^Barbu (took (?:10|[2-9JQKA])[♣♦♥♠]|drew from stock) and discarded (?:10|[2-9JQKA])[♣♦♥♠]\.$/);
    expect(Math.abs(original.height - (await board.boundingBox())!.height)).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}

test("Gin offers both draw buttons and disables the upcard only for a forced stock draw", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  let session = transitionGinSession(transitionGinSession(createGinSession(1), { type: "pass" }), { type: "pass" });
  await seed(page, session);
  const actions = page.getByLabel("Gin turn actions");
  await expect(actions.getByRole("button", { name: "Take upcard", exact: true })).toBeDisabled();
  await expect(page.locator(".pile").filter({ hasText: "Upcard" })).toBeDisabled();
  await expect(page.locator(".turn-prompt")).toHaveText("Both players passed. Draw from the stock.");
  await actions.getByRole("button", { name: "Draw stock", exact: true }).click();
  session = await saved(page);
  expect(session.hand.hands[0]).toHaveLength(11);
  session = advanceGinOpponent(transitionGinSession(session, { type: "discard", cardId: session.hand.hands[0][0].id }));
  expect(session.hand.phase).toBe("draw");
  expect(session.hand.turn).toBe(0);
  await seed(page, session);
  for (const name of ["Draw stock", "Take upcard"]) {
    await expect(actions.getByRole("button", { name, exact: true })).toBeEnabled();
    await expect(actions.getByRole("button", { name, exact: true })).toBeInViewport();
  }
  const bounds = (await actions.boundingBox())!;
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(568);
  await page.screenshot({ path: info.outputPath("gin-draw-actions.png"), fullPage: true });
  const upcard = session.hand.discards.at(-1)!;
  await actions.getByRole("button", { name: "Take upcard", exact: true }).click();
  const after = await saved(page);
  expect(after.hand.hands[0]).toHaveLength(11);
  expect(after.hand.hands[0]).toContainEqual(upcard);
  expect(after.hand.stock).toEqual(session.hand.stock);
  expect(after.hand.blockedDiscard).toBe(upcard.id);
  await expect(page.locator(".pile").filter({ hasText: "Upcard" })).toBeDisabled();
});

test("Gin completes a played hand and advances once without stale points", async ({ page }, info) => {
  await seed(page);
  await expect(page.getByRole("button", { name: "Review your decisions", exact: true })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Turn guidance", exact: true })).toHaveCount(0);
  let session = await saved(page), count = 0;
  while (session.hand.phase !== "complete" && count++ < 100) { await move(page, session); session = await saved(page); }
  expect(session.hand.phase).toBe("complete");
  await expect(page.getByLabel("Barbu's melds", { exact: true })).toBeVisible();
  const review = page.getByRole("region", { name: "Your hand in review", exact: true });
  await expect(review).toHaveCount(0);
  const unchanged = await page.evaluate(key => localStorage.getItem(key), ginSaveKey);
  const reviewButton = page.getByRole("button", { name: "Review your decisions", exact: true });
  await expect(reviewButton).toHaveAttribute("aria-expanded", "false");
  await reviewButton.click();
  await expect(page.getByRole("button", { name: "Hide decision review", exact: true })).toHaveAttribute("aria-expanded", "true");
  await expect(review).toBeVisible();
  const decisions = await review.getByRole("heading", { level: 3 }).allTextContents();
  expect(decisions.length).toBeGreaterThan(0);
  expect(decisions.length).toBeLessThanOrEqual(3);
  expect(await page.evaluate(key => localStorage.getItem(key), ginSaveKey)).toBe(unchanged);
  expect(await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBeNull();
  await page.screenshot({ path: info.outputPath("gin-independent-review.png"), fullPage: true });
  await page.getByRole("button", { name: "Hide decision review", exact: true }).click();
  await expect(review).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Suggested next lesson", exact: true })).toHaveCount(0);
  await expect(reviewButton).toHaveAttribute("aria-expanded", "false");
  await page.reload();
  await page.getByRole("button", { name: "Continue Gin Rummy", exact: true }).click();
  await page.getByRole("button", { name: "Review your decisions", exact: true }).click();
  expect(await review.getByRole("heading", { level: 3 }).allTextContents()).toEqual(decisions);
  await page.getByRole("region", { name: "Suggested next lesson", exact: true }).getByRole("button").click();
  await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeVisible();
  expect(await saved(page)).toEqual(session);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
  await page.getByRole("button", { name: "Continue Gin Rummy", exact: true }).click();
  await expect(review).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("gin-result.png"), fullPage: true });
  await page.getByRole("button", { name: "Next hand", exact: true }).click();
  expect((await saved(page)).handNumber).toBe(2);
  expect((await saved(page)).scores).toEqual(session.scores);
});

test("Gin game completion is announced, survives reload and cannot replay a recorded result", async ({ page }) => {
  let session = createGinSession(1), count = 0;
  while (!ginComplete(session) && count++ < 2000) session = transitionGinSession(session,
    session.hand.phase === "complete" ? { type: "next", seed: count } : chooseGinAction(ginObservation(session)));
  expect(ginComplete(session)).toBe(true);
  await page.addInitScript(() => { (window as any).ginCompletions = []; window.addEventListener("barbu:game-completed", event => (window as any).ginCompletions.push((event as CustomEvent).detail)); });
  await seed(page, session);
  await expect(page.getByRole("button", { name: "New game", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Review your decisions", exact: true }).click();
  await expect(page.getByRole("region", { name: "Your hand in review", exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as any).ginCompletions)).toHaveLength(1);
  await expect(page.getByRole("button", { name: "Replay hand", exact: true })).toHaveCount(0);
  await page.reload();
  await page.getByRole("button", { name: "Continue Gin Rummy", exact: true }).click();
  expect(ginComplete(await saved(page))).toBe(true);
  await page.getByRole("button", { name: "New game", exact: true }).click();
  expect(ginComplete(await saved(page))).toBe(false);
  await expect(page.getByLabel("Your Gin Rummy hand", { exact: true })).toBeVisible();
});

test("Gin teaches every authored decision and persists progress separately from play", async ({ page }, info) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 320, height: 568 });
  await seed(page);
  const before = await saved(page);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  for (const topic of Object.keys(ginExercises)) {
    const steps = ginCourseLearningSteps(topic);
    if (topic === "knock") {
      await page.getByRole("button", { name: "Continue lesson", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Build a run", exact: true })).toBeVisible();
      for (const [index, card] of ["K C", "5 H"].entries()) {
        await page.getByRole("button", { name: "Take upcard", exact: true }).last().click();
        await page.getByLabel("Your Gin Rummy hand").getByRole("button", { name: card, exact: true }).click();
        await page.getByRole("button", { name: "Discard", exact: true }).click();
        await page.getByRole("button", { name: index ? "Finish mini-hand" : "Next turn", exact: true }).click();
      }
      await expect(page.getByRole("status")).toHaveText("Mini-hand complete.");
      await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
    }
    await page.getByRole("button", { name: /^(Start lesson|Continue lesson)$/ }).click();
    await page.getByRole("button", { name: ginHasInteractiveExample(topic) ? "Play example" : "See example", exact: true }).click();
    if (!ginHasInteractiveExample(topic)) await page.getByRole("button", { name: "Try cards", exact: true }).click();
    for (let index = 0; index < steps.length; index++) {
      const step = steps[index];
      const choices = ginExerciseChoices(topic, step);
      const correct = choices.find(choice => ginExerciseAnswer(topic, step, choice.id).good)!;
      await expect(page.locator(".contract-status")).toContainText(`Decision ${index + 1} of ${steps.length}`);
      if (ginSelectsCard(topic, step)) {
        const card = step.hand.find(card => card.id === correct.id)!;
        await page.getByLabel("Your Gin Rummy exercise hand").getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
      } else await page.getByRole("button", { name: correct.label, exact: true }).click();
      await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeInViewport();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.locator(".outcome")).toHaveText("Good");
      await expect(page.getByRole("region", { name: ginFeedbackBreakdown(topic, step, correct.id).label, exact: true })).toBeVisible();
      if (index === 0) await page.screenshot({ path: info.outputPath(`gin-${topic}.png`), fullPage: true });
      await page.getByRole("button", { name: index === steps.length - 1 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await expect(page.getByRole("status")).toHaveText(topic === "match-pressure" ? "Gin Rummy learning path complete." : "Topic complete.");
    await expect(page.getByRole("button", { name: "Go to Play", exact: true })).toBeVisible();
    await expect(page.getByLabel("Learning summary")).toContainText(`${steps.length} of ${steps.length} decisions`);
    if (topic === "match-pressure") {
      await expect(page.getByRole("button", { name: "Next lesson", exact: true })).toHaveCount(0);
      await page.getByRole("button", { name: "Go to Play", exact: true }).click();
      await page.getByRole("button", { name: "Continue Gin Rummy", exact: true }).click();
      expect(await saved(page)).toEqual(before);
      await page.getByRole("button", { name: "Table", exact: true }).first().click();
      await page.getByRole("tab", { name: "Learn", exact: true }).click();
    } else await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  }
  await expect(page.getByLabel("Gin Rummy course progress")).toContainText(`${lessonCount} / ${lessonCount} complete`);
  expect(await saved(page)).toEqual(before);
  await page.reload();
  await page.getByRole("button", { name: "Open Gin Rummy", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await expect(page.getByLabel("Gin Rummy course progress")).toContainText(`${lessonCount} / ${lessonCount} complete`);
  await page.getByRole("button", { name: /^Game rules/ }).click();
  await expect(page.getByRole("heading", { name: "Gin Rummy rules", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Back to Gin Rummy table", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Gin Rummy table", exact: true })).toBeVisible();
});

test("Gin starts and remains usable when storage is unavailable", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw Error("Unavailable"); } }));
  await page.goto("/");
  await page.getByRole("button", { name: "Open Gin Rummy", exact: true }).click();
  await page.getByRole("button", { name: "Play Gin Rummy", exact: true }).click();
  await expect(page.getByLabel("Your Gin Rummy hand", { exact: true }).getByRole("button")).toHaveCount(10);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("button", { name: "Continue Gin Rummy", exact: true }).click();
  await expect(page.getByLabel("Your Gin Rummy hand", { exact: true })).toBeVisible();
});

test("Gin lesson distinguishes an illegal declaration from a risky decision", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open Gin Rummy", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await page.getByRole("button", { name: "Try cards: Knock or keep playing", exact: true }).click();
  await page.getByRole("button", { name: "Go gin", exact: true }).click();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  await expect(page.locator(".outcome")).toHaveText("Illegal");
  await expect(page.locator(".explanation")).toContainText("Gin needs zero deadwood");
});

test("a new Gin player can finish a lesson, try guidance and resume independent play", async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem("barbu.practiceSeed.v1", "1"));
  await page.goto("/");
  await page.getByRole("button", { name: "Open Gin Rummy", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await page.screenshot({ path: info.outputPath("gin-newcomer-learn.png"), fullPage: true, scale: "css" });
  await page.getByRole("button", { name: "Start lesson", exact: true }).click();
  await page.getByRole("button", { name: "See example", exact: true }).click();
  await page.getByRole("button", { name: "Try cards", exact: true }).click();
  for (const [index, step] of ginLearningSteps("melds").entries()) {
    const choice = ginExerciseChoices("melds", step).find(choice => ginExerciseAnswer("melds", step, choice.id).good)!;
    const card = step.hand.find(card => card.id === choice.id)!;
    await page.getByLabel("Your Gin Rummy exercise hand").getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await page.getByRole("button", { name: index === 2 ? "Finish topic" : "Next decision", exact: true }).click();
  }
  await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  await expect(page.getByLabel("Gin Rummy course progress")).toContainText(`1 / ${lessonCount} complete`);
  await startGuidedHand(page);
  const actions = page.getByLabel("Gin turn actions"), hand = page.getByLabel("Your Gin Rummy hand", { exact: true });
  await actions.getByRole("button", { name: "Take upcard", exact: true }).click();
  await expect(page.getByRole("region", { name: "Turn guidance", exact: true })).toContainText("11");
  await actions.getByRole("button", { name: "Continue", exact: true }).click();
  await hand.locator("button.legal").first().click();
  await actions.getByRole("button", { name: "Discard", exact: true }).click();
  await actions.getByRole("button", { name: "Continue", exact: true }).click();
  await actions.getByRole("button", { name: "Table", exact: true }).click();
  expect(await page.evaluate(key => localStorage.getItem(key), ginSaveKey)).toBeNull();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await expect(page.getByLabel("Gin Rummy course progress")).toContainText(`1 / ${lessonCount} complete`);
  await page.getByRole("tab", { name: "Play", exact: true }).click();
  await page.getByRole("button", { name: "Play Gin Rummy", exact: true }).click();
  await expect(hand.getByRole("button")).toHaveCount(10);
  const opening = await saved(page);
  await actions.getByRole("button", { name: opening.hand.phase === "offer" ? "Take upcard" : "Draw stock", exact: true }).click();
  await expect(hand.getByRole("button")).toHaveCount(11);
  await hand.locator("button.legal").first().click();
  await actions.getByRole("button", { name: "Discard", exact: true }).click();
  const played = await saved(page);
  await page.reload();
  await page.getByRole("button", { name: "Continue Gin Rummy", exact: true }).click();
  expect(await saved(page)).toEqual(played);
  await page.screenshot({ path: info.outputPath("gin-newcomer-resumed-play.png"), scale: "css" });
  expect(errors).toEqual([]);
});

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 1280, height: 800 }]) {
  test(`Gin lessons keep cards and checked choices stable at ${viewport.width}x${viewport.height}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.getByRole("button", { name: "Open Gin Rummy", exact: true }).click();
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    const hand = page.getByLabel("Your Gin Rummy exercise hand", { exact: true });
    const guidance = page.getByRole("region", { name: "Turn guidance", exact: true });
    const actions = page.locator(".action-row");
    async function geometry() {
      const feedback = (await guidance.boundingBox())!, cards = (await hand.boundingBox())!, buttons = (await actions.boundingBox())!;
      expect(cards.y).toBeGreaterThanOrEqual(feedback.y + feedback.height);
      expect(buttons.y).toBeGreaterThanOrEqual(cards.y + cards.height);
      expect(buttons.y + buttons.height).toBeLessThanOrEqual(viewport.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      return [feedback, cards, buttons].map(box => [box.y, box.height]);
    }
    for (const topic of Object.keys(ginExercises)) {
      await page.locator(`[data-skill="gin-${topic}"] .exercise-shortcut`).click();
      for (const [index, step] of [ginLearningSteps(topic)[0], ginLearningSteps(topic)[0].followUp!].entries()) {
        const choice = ginExerciseChoices(topic, step).find(choice => !ginExerciseAnswer(topic, step, choice.id).good)!;
        if (ginSelectsCard(topic, step)) {
          const card = step.hand.find(card => card.id === choice.id)!;
          await hand.getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
        } else await page.getByRole("button", { name: choice.label, exact: true }).click();
        const before = await geometry();
        await page.getByRole("button", { name: "Check answer", exact: true }).click();
        expect(await geometry()).toEqual(before);
        await expect(hand.getByRole("button")).toHaveCount(0);
        if (!ginSelectsCard(topic, step)) {
          const selected = page.getByRole("button", { name: choice.label, exact: true });
          await expect(selected).toBeDisabled();
          await expect(selected).toHaveAttribute("aria-pressed", "true");
        }
        await expect.poll(() => hand.locator("img").evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
        if (index === 0) await page.screenshot({ path: info.outputPath(`gin-${topic}-locked-feedback.png`), scale: "css" });
        await page.getByRole("button", { name: index === 0 ? "Try another example" : "Next decision", exact: true }).click();
      }
      await page.getByRole("button", { name: "Table", exact: true }).first().click();
    }
    await expect(page.getByLabel("Gin Rummy course progress")).toContainText(`0 / ${lessonCount} complete`);
    expect(await page.evaluate(key => localStorage.getItem(key), ginSaveKey)).toBeNull();
  });
}

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`Gin settlement keeps exposed hands and actions separate at ${viewport.width}x${viewport.height}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => localStorage.setItem("barbu.courseProgress.v1", JSON.stringify({
      "gin-melds": true, "gin-deadwood": true, "gin-draw": true, "gin-turn": true, "gin-build-run": true, "gin-knock": true, "gin-gin": true
    })));
    await page.goto("/");
    await page.getByRole("button", { name: "Open Gin Rummy", exact: true }).click();
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    await expect(page.getByLabel("Gin Rummy course progress")).toContainText(`7 / ${lessonCount} complete`);
    await page.getByRole("button", { name: "Continue lesson", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Layoffs and undercuts", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "See example", exact: true }).click();
    await page.getByRole("button", { name: "Try cards", exact: true }).click();
    async function geometry() {
      const selectors = [".table-play-topbar", ".play-board-region", ".coach-feedback.reserved", '[aria-label="Your Gin Rummy exercise hand"]', ".action-row"];
      let bottom = 0;
      const boxes = [];
      for (const selector of selectors) {
        const box = (await page.locator(selector).boundingBox())!;
        expect(box.y, `${selector} must not overlap the previous region`).toBeGreaterThanOrEqual(bottom - 1);
        bottom = box.y + box.height;
        boxes.push(box);
      }
      expect(bottom).toBeLessThanOrEqual(viewport.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      return boxes;
    }
    for (const [index, step] of ginLearningSteps("settlement").entries()) {
      await expect(page.getByLabel("Barbu's exposed Gin exercise hand").locator(".card-face")).toHaveCount(10);
      const before = await geometry();
      const correct = ginExerciseChoices("settlement", step).find(choice => ginExerciseAnswer("settlement", step, choice.id).good)!;
      if (ginSelectsCard("settlement", step)) {
        await page.getByLabel("Your Gin Rummy exercise hand").getByRole("button", { name: `${correct.id.slice(0, -1)} ${correct.id.at(-1)}`, exact: true }).click();
      } else await page.getByRole("button", { name: correct.label, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      const after = await geometry();
      expect(after.map(box => [box.y, box.height])).toEqual(before.map(box => [box.y, box.height]));
      await expect(page.getByRole("region", { name: "Hand score breakdown", exact: true })).toBeVisible();
      await page.screenshot({ path: info.outputPath(`gin-settlement-${index}.png`), scale: "css" });
      await page.getByRole("button", { name: index === 2 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await expect(page.getByRole("status")).toHaveText("Topic complete.");
    await page.getByText("Review decisions", { exact: true }).click();
    await page.locator(".decision-review > summary").first().click();
    const review = page.getByRole("region", { name: "Decision 1 review", exact: true });
    await expect(review.getByRole("group", { name: "Barbu's exposed hand (knocker)", exact: true }).locator(".card-face")).toHaveCount(10);
    await expect(review.getByRole("group", { name: "Your hand (defender)", exact: true }).locator(".card-face")).toHaveCount(10);
    expect(await page.evaluate(key => localStorage.getItem(key), ginSaveKey)).toBeNull();
  });
}
