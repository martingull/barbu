import { expect, test, type Page } from "@playwright/test";
import { euchreDef, euchreTopics } from "../../src/games/euchre";
import { euchreReviewAdapter, euchreReviewStep } from "../../src/lessons/euchre/review";
import { euchreExerciseChoices } from "../../src/lessons/euchre/exercises";
import { evaluateEuchreAnswer } from "../../src/domain/euchreLearning";
import { planLearningReview, type ReviewDecision } from "../../src/domain/learningReview";
import type { LearningEvidence } from "../../src/domain/learningEvidence";
import { createEuchreSession } from "../../src/domain/euchreSession";
import { euchreSaveKey, saveEuchreSession } from "../../src/persistence/euchreSave";
import { createHeartsSession } from "../../src/domain/heartsSession";
import { heartsSaveKey, saveHeartsSession } from "../../src/persistence/heartsSave";
import { compareEuchreCards } from "../../src/presentation/euchreDisplay";
import { sortCardsForDisplay } from "../../src/presentation/cardOrdering";
import { formatCardLabel } from "../../src/presentation/cardDisplay";

const evidenceKey = "barbu.learningEvidence.v1", progressKey = "barbu.courseProgress.v1", weak = { attempts: 2, correct: 1, total: 3 };
async function seed(page: Page, evidence: LearningEvidence, completed = Object.keys(evidence)) {
  const saves = {
    [euchreSaveKey]: saveEuchreSession(createEuchreSession(7), "2026-11-28T12:00:00Z"),
    [heartsSaveKey]: saveHeartsSession(createHeartsSession(3), "2026-11-28T12:00:00Z")
  };
  await page.addInitScript(({ evidence, completed, saves, evidenceKey, progressKey }) => {
    if (localStorage.getItem("euchre-review-test")) return;
    localStorage.setItem("euchre-review-test", "1");
    localStorage.setItem(evidenceKey, JSON.stringify({ version: 1, skills: evidence }));
    localStorage.setItem(progressKey, JSON.stringify(Object.fromEntries(completed.map(id => [id, true]))));
    for (const [key, value] of Object.entries(saves)) localStorage.setItem(key, JSON.stringify(value));
  }, { evidence, completed, saves, evidenceKey, progressKey });
  await page.goto("/?preview=euchre&tab=learn");
}
async function stored(page: Page) {
  return page.evaluate(({ evidenceKey, progressKey, keys }) => ({
    evidence: JSON.parse(localStorage.getItem(evidenceKey)!).skills, progress: localStorage.getItem(progressKey),
    history: localStorage.getItem("barbu.playHistory.v1"), saves: keys.map(key => localStorage.getItem(key))
  }), { evidenceKey, progressKey, keys: [euchreSaveKey, heartsSaveKey] });
}
function planFor(evidence: LearningEvidence) {
  return planLearningReview(euchreTopics.map(topic => ({ ...topic, positions: euchreReviewAdapter.positions[topic.action] })), evidence,
    Object.fromEntries(Object.keys(evidence).map(id => [id, true])));
}
async function answer(page: Page, decision: ReviewDecision, good = true) {
  const step = euchreReviewStep(decision.action, decision.position);
  const choice = euchreExerciseChoices(step).find(choice => evaluateEuchreAnswer(step, choice.id).good === good)!;
  await expect(page.getByText("Worked example", { exact: true })).toHaveCount(0);
  await expect(page.locator(".explanation")).toHaveCount(0);
  const hand = page.getByLabel("Your Euchre exercise hand", { exact: true });
  const cards = sortCardsForDisplay(step.hand, compareEuchreCards(step.trump));
  if (["bower", "follow", "discard", "partner", "win-enough"].includes(step.kind)) {
    expect(await hand.getByRole("button").evaluateAll(buttons => buttons.map(button => button.getAttribute("aria-label"))))
      .toEqual(cards.map(card => `${card.rank} ${card.suit}`));
    const card = step.hand.find(card => card.id === choice.id)!;
    await hand.getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
  } else {
    if (cards.length) expect(await hand.locator("img").evaluateAll(images => images.map(image => image.getAttribute("alt")))).toEqual(cards.map(formatCardLabel));
    await page.getByLabel("Euchre answer choices", { exact: true }).getByRole("button", { name: choice.label, exact: true }).click();
  }
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  const result = evaluateEuchreAnswer(step, choice.id);
  await expect(page.locator(".outcome")).toHaveText(result.good ? "Good" : result.illegal ? "Illegal" : "Risky");
  await expect(page.getByRole("button", { name: "Try another example", exact: true })).toHaveCount(0);
}
async function next(page: Page, last: boolean) {
  const button = page.getByRole("button", { name: last ? "Finish review" : "Next decision", exact: true });
  await expect(button).toBeInViewport({ ratio: 1 });
  await button.click();
}

for (const size of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`Euchre mixed review fits ${size.width}px, preserves four-card tricks and trump-aware recaps`, async ({ page }, info) => {
    await page.setViewportSize(size);
    const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
    const evidence = { "euchre-first-trick": weak, "euchre-bowers": weak, "euchre-second": weak, "hearts-object": weak };
    await seed(page, evidence);
    const before = await stored(page), plan = planFor(evidence);
    await expect(page.getByRole("button", { name: "Continue lesson", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of plan.entries()) {
      await expect(page.locator(".contract-status")).toContainText(`${index + 1} of 5`);
      const region = page.locator(decision.action === "first-trick" ? ".play-board-region" : ".position-facts");
      const beforePosition = (await region.boundingBox())!;
      await answer(page, decision, index !== 1);
      const afterPosition = (await region.boundingBox())!;
      expect(afterPosition.y).toBeCloseTo(beforePosition.y, 0);
      expect(afterPosition.height).toBeCloseTo(beforePosition.height, 0);
      if (decision.action === "first-trick") await expect(page.getByLabel("Euchre exercise table", { exact: true }).locator("img")).toHaveCount(4);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect.poll(() => page.locator("img").evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
      await expect(page.getByRole("button", { name: index === 4 ? "Finish review" : "Next decision", exact: true })).toBeInViewport({ ratio: 1 });
      if (index < 3) await page.screenshot({ path: info.outputPath(`euchre-review-${decision.action}.png`) });
      await next(page, index === 4);
    }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    await expect(page.getByLabel("Learning summary")).toContainText("4 of 5 decisions matched");
    const after = await stored(page);
    expect(after).toMatchObject({ progress: before.progress, history: before.history, saves: before.saves });
    expect(after.evidence["euchre-first-trick"]).toEqual({ ...weak, review: { attempts: 1, correct: 2, total: 2, nextPosition: 2 } });
    expect(after.evidence["euchre-bowers"].review).toMatchObject({ correct: 1, total: 2 });
    expect(after.evidence["hearts-object"]).toEqual(weak);
    await page.getByText("Review decisions", { exact: true }).click();
    const recap = page.locator(".decision-review").nth(1);
    await recap.locator("summary").click();
    const step = euchreReviewStep("bowers", 0);
    expect(await recap.getByRole("group", { name: "Your cards", exact: true }).locator("img").evaluateAll(images => images.map(image => image.getAttribute("alt"))))
      .toEqual(sortCardsForDisplay(step.hand, compareEuchreCards(step.trump)).map(formatCardLabel));
    await page.screenshot({ path: info.outputPath("euchre-review-result.png"), fullPage: true });
    await page.getByRole("button", { name: "More review", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("1 of 3");
    await expect(page.getByRole("heading", { name: "A jack outranks an ace", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    expect(await stored(page)).toEqual(after);
    expect(errors).toEqual([]);
  });
}

for (const topic of euchreTopics) {
  test(`${topic.title} review completes three independent decisions without new lesson credit`, async ({ page }) => {
    const evidence = { [topic.id]: weak };
    await seed(page, evidence);
    const before = await stored(page);
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of planFor(evidence).entries()) { await answer(page, decision); await next(page, index === 2); }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    await expect(page.getByRole("button", { name: "More review", exact: true })).toHaveCount(0);
    const after = await stored(page);
    expect(after.evidence[topic.id]).toEqual({ ...weak, review: { attempts: 1, correct: 3, total: 3, nextPosition: 3 } });
    expect(after).toMatchObject({ progress: before.progress, history: before.history, saves: before.saves });
    await page.getByRole("button", { name: "Go to Play", exact: true }).click();
    await expect(page.getByRole("button", { name: "Continue Euchre", exact: true })).toBeVisible();
  });
}

test("Euchre hand review keeps later checkpoints independent after a legal risky discard", async ({ page }) => {
  const evidence = { "euchre-hand": weak };
  await seed(page, evidence);
  const before = await stored(page), plan = planFor(evidence);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  await answer(page, plan[0]); await next(page, false);
  await answer(page, plan[1], false); await next(page, false);
  const step = euchreReviewStep("hand", 2);
  expect(await page.getByLabel("Your Euchre exercise hand", { exact: true }).getByRole("button").evaluateAll(buttons => buttons.map(button => button.getAttribute("aria-label"))))
    .toEqual(sortCardsForDisplay(step.hand, compareEuchreCards(step.trump)).map(card => `${card.rank} ${card.suit}`));
  await answer(page, plan[2]);
  await expect(page.getByLabel("Turn guidance", { exact: true })).not.toContainText("after your own dealer discard");
  await expect(page.getByLabel("Euchre exercise table", { exact: true }).locator("img")).toHaveCount(3);
  await next(page, true);
  await expect(page.getByLabel("Learning summary")).toContainText("2 of 3 decisions matched");
  expect((await stored(page)).saves).toEqual(before.saves);
});

test("Euchre review respects legacy flags, clean results, abandonment, reload and game-scoped reset", async ({ page }) => {
  const evidence = { "euchre-bowers": { ...weak, correct: 3 }, "euchre-follow": weak, "hearts-object": weak };
  await seed(page, evidence, euchreDef.learnSteps.map(step => step.id));
  const before = await stored(page), plan = planFor({ "euchre-follow": weak });
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  await answer(page, plan[0]); await next(page, false);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  expect(await stored(page)).toEqual(before);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  for (const [index, decision] of plan.entries()) { await answer(page, decision); await next(page, index === 2); }
  await page.reload();
  await expect(page.getByLabel("Euchre progress", { exact: true })).toContainText(`${euchreDef.learnSteps.length} / ${euchreDef.learnSteps.length} complete`);
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Reset lessons", exact: true }).click();
  const after = await stored(page);
  expect(after.evidence).toEqual({ "hearts-object": weak });
  expect(after).toMatchObject({ history: before.history, saves: before.saves });
});
