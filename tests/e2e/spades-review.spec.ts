import { expect, test, type Page } from "@playwright/test";
import { spadesDef } from "../../src/games/spades";
import { createSpadesSession } from "../../src/domain/spadesSession";
import { saveSpadesSession, spadesSaveKey } from "../../src/persistence/spadesSave";
import { planLearningReview, type ReviewDecision } from "../../src/domain/learningReview";
import type { LearningEvidence } from "../../src/domain/learningEvidence";
import { spadesReviewAdapter, spadesChoiceReviewStep } from "../../src/lessons/spades/review";
import { drillDecision } from "../../src/lessons/drillDecision";

const evidenceKey = "barbu.learningEvidence.v1", progressKey = "barbu.courseProgress.v1", historyKey = "barbu.playHistory.v1";
const weak = { attempts: 2, correct: 1, total: 3 };
const skills = spadesDef.learnSteps.map(step => ({ id: step.id, title: step.title, action: step.action, positions: spadesReviewAdapter.positions[step.action] ?? 0 }));
async function seed(page: Page, evidence: LearningEvidence, completed = Object.keys(evidence)) {
  await page.addInitScript(({ evidence, completed, saved, evidenceKey, progressKey, historyKey, saveKey }) => {
    if (localStorage.getItem("spades-review.initialised")) return;
    localStorage.setItem("spades-review.initialised", "1");
    localStorage.setItem(evidenceKey, JSON.stringify({ version: 1, skills: evidence }));
    localStorage.setItem(progressKey, JSON.stringify(Object.fromEntries(completed.map(id => [id, true]))));
    localStorage.setItem(historyKey, "[]");
    localStorage.setItem(saveKey, JSON.stringify(saved));
  }, { evidence, completed, saved: saveSpadesSession(createSpadesSession(5), "2026-11-28T12:00:00Z"), evidenceKey, progressKey, historyKey, saveKey: spadesSaveKey });
}
async function open(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Open Spades", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
}
async function stored(page: Page) {
  return page.evaluate(({ evidenceKey, progressKey, historyKey, saveKey }) => ({
    evidence: JSON.parse(localStorage.getItem(evidenceKey)!).skills,
    progress: localStorage.getItem(progressKey), history: localStorage.getItem(historyKey), save: localStorage.getItem(saveKey)
  }), { evidenceKey, progressKey, historyKey, saveKey: spadesSaveKey });
}
async function answer(page: Page, decision: ReviewDecision, correct = true) {
  const exercise = spadesReviewAdapter.load(decision, 0);
  if ("trick" in exercise) {
    const card = exercise.trick.hand.find(card => drillDecision(exercise, card).result.clean === correct)!;
    await page.getByLabel("Your drill hand", { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
  } else {
    const step = spadesChoiceReviewStep(decision.action, decision.position);
    const choice = step.options.find(option => (option.id === step.correct) === correct)!;
    await page.getByRole("group", { name: "Spades answer choices", exact: true }).getByRole("button", { name: choice.label, exact: true }).click();
  }
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
}
async function next(page: Page, last: boolean) {
  const button = page.getByRole("button", { name: last ? "Finish review" : "Next decision", exact: true });
  await expect(button).toBeInViewport({ ratio: 1 }); await button.click();
}

for (const size of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`mixed Spades review fits ${size.width}, records once and preserves lessons, history and a saved match`, async ({ page }, info) => {
    await page.setViewportSize(size);
    const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
    const evidence = { "spades-books": { ...weak, correct: 0 }, "spades-nil": weak, "whist-object": weak };
    await seed(page, evidence); await open(page);
    const before = await stored(page);
    const plan = planLearningReview(skills, evidence, Object.fromEntries(Object.keys(evidence).map(id => [id, true])));
    await expect(page.getByRole("button", { name: "Continue lesson", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of plan.entries()) {
      await expect(page.locator(".contract-status")).toContainText(`${index + 1} of 5`);
      await expect(page.getByText("Worked example", { exact: true })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeInViewport({ ratio: 1 });
      const board = await page.locator(".play-board-region").count() ? await page.locator(".play-board-region").boundingBox() : null;
      if (decision.action === "bid") await expect(page.getByLabel("Your Spades bidding exercise hand", { exact: true }).locator("img")).toHaveCount(13);
      await answer(page, decision, index !== 0);
      await expect(page.getByRole("button", { name: "Try another example", exact: true })).toHaveCount(0);
      await expect(page.getByRole("button", { name: index === plan.length - 1 ? "Finish review" : "Next decision", exact: true })).toBeInViewport({ ratio: 1 });
      await expect.poll(() => page.locator("img.card-face").evaluateAll(images => images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
      if (board) expect((await page.locator(".play-board-region").boundingBox())!.height).toBeCloseTo(board.height, 0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (index < 2) await page.screenshot({ path: info.outputPath(`spades-review-${size.width}-${decision.action}.png`) });
      await next(page, index === plan.length - 1);
    }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    const after = await stored(page);
    expect(after.progress).toBe(before.progress); expect(after.history).toBe(before.history); expect(after.save).toBe(before.save);
    expect(after.evidence["whist-object"]).toEqual(weak);
    expect(after.evidence["spades-books"]).toEqual({ ...evidence["spades-books"], review: { attempts: 1, correct: 2, total: 3, nextPosition: 3 } });
    expect(after.evidence["spades-nil"].review).toMatchObject({ attempts: 1, correct: 2, total: 2 });
    await page.getByText("Review decisions", { exact: true }).click();
    await expect(page.locator(".decision-review")).toHaveCount(5);
    await page.getByRole("button", { name: "More review", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("1 of 3");
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    expect((await stored(page)).evidence).toEqual(after.evidence);
    await open(page);
    expect((await stored(page)).evidence).toEqual(after.evidence);
    expect(errors).toEqual([]);
  });
}

for (const action of ["object", "score", "settle", "lead", "bid-risk", "bid-pressure", "counting", "cover-nil", "attack-nil", "match-plan"]) {
  test(`a clean ${action} review clears only its Spades recommendation`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    const topic = spadesDef.learnSteps.find(step => step.action === action)!;
    const evidence = { [topic.id]: weak, "whist-object": weak };
    await seed(page, evidence); await open(page);
    const before = await stored(page);
    const plan = planLearningReview(skills, evidence, { [topic.id]: true, "whist-object": true });
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of plan.entries()) { await answer(page, decision); await next(page, index === plan.length - 1); }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
    await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
    await expect(page.locator(`[data-skill="${topic.id}"]`)).toContainText(`Review ${plan.length}/${plan.length}`);
    const after = await stored(page);
    expect(after.progress).toBe(before.progress); expect(after.save).toBe(before.save); expect(after.history).toBe(before.history);
    expect(after.evidence[topic.id]).toEqual({ ...weak, review: { attempts: 1, correct: plan.length, total: plan.length, nextPosition: plan.length } });
    await open(page); await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
  });
}

test("abandoning Spades review writes nothing and restarts with no selected answer", async ({ page }) => {
  const evidence = { "spades-books": weak };
  await seed(page, evidence); await open(page);
  const before = await stored(page);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  const plan = planLearningReview(skills, evidence, { "spades-books": true });
  await answer(page, plan[0]); await next(page, false);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  expect(await stored(page)).toEqual(before);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  await expect(page.locator(".contract-status")).toContainText("1 of 3");
  await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeDisabled();
});

test("legacy completion and clean lessons do not invent review, and reset stays scoped to Spades", async ({ page }) => {
  await seed(page, { "spades-books": { ...weak, correct: 3 }, "whist-object": weak }, [...spadesDef.learnSteps.map(step => step.id), "whist-object"]);
  await open(page);
  const before = await stored(page);
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Reset lessons", exact: true }).click();
  const after = await stored(page);
  expect(after.evidence).toEqual({ "whist-object": weak });
  expect(after.save).toBe(before.save); expect(after.history).toBe(before.history);
});
