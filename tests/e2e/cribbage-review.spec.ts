import { expect, test, type Page } from "@playwright/test";
import { cribbageDef, cribbageTopics } from "../../src/games/cribbage";
import { cribbageReviewAdapter, cribbageReviewStep } from "../../src/lessons/cribbage/review";
import { cribbageLearningSteps, cribbageExerciseGroups, cribbageQuestionAnswer, cribbageQuestionChoices, cribbageAnswerLabel } from "../../src/lessons/cribbage/exercises";
import { planLearningReview, type ReviewDecision } from "../../src/domain/learningReview";
import type { LearningEvidence } from "../../src/domain/learningEvidence";
import type { CribbageQuestion } from "../../src/domain/cribbageLearning";
import { createCribbageSession } from "../../src/domain/cribbage";
import { cribbageSaveKey, saveCribbageSession } from "../../src/persistence/cribbageSave";
import { compareCribbageCardsForDisplay, sortCardsForDisplay } from "../../src/presentation/cardOrdering";
import { formatCardLabel } from "../../src/presentation/cardDisplay";

const learn = "/?preview=cribbage&tab=learn", evidenceKey = "barbu.learningEvidence.v1", progressKey = "barbu.courseProgress.v1";
const weak = { attempts: 2, correct: 1, total: 3 };
async function seed(page: Page, evidence: LearningEvidence, completed = Object.keys(evidence)) {
  const saved = saveCribbageSession(createCribbageSession(7), "2026-11-28T12:00:00Z");
  await page.addInitScript(({ evidence, completed, saved, evidenceKey, progressKey, key }) => {
    if (localStorage.getItem("cribbage-review-test")) return;
    localStorage.setItem("cribbage-review-test", "1");
    localStorage.setItem(evidenceKey, JSON.stringify({ version: 1, skills: evidence }));
    localStorage.setItem(progressKey, JSON.stringify(Object.fromEntries(completed.map(id => [id, true]))));
    localStorage.setItem(key, JSON.stringify(saved));
  }, { evidence, completed, saved, evidenceKey, progressKey, key: cribbageSaveKey });
  await page.goto(learn);
}
async function stored(page: Page) {
  return page.evaluate(({ evidenceKey, progressKey, key }) => ({
    evidence: JSON.parse(localStorage.getItem(evidenceKey)!).skills, progress: localStorage.getItem(progressKey),
    history: localStorage.getItem("barbu.playHistory.v1"), saved: localStorage.getItem(key)
  }), { evidenceKey, progressKey, key: cribbageSaveKey });
}
function planFor(evidence: LearningEvidence) {
  return planLearningReview(cribbageTopics.map(topic => ({ ...topic, positions: cribbageReviewAdapter.positions[topic.action] })), evidence,
    Object.fromEntries(Object.keys(evidence).map(id => [id, true])));
}
async function choose(page: Page, question: CribbageQuestion, good = true, openPoints = false) {
  const correct = cribbageQuestionAnswer(question), id = good ? correct : cribbageQuestionChoices(question).find(id => id !== correct)!;
  const choice = page.getByLabel("Cribbage answer choices", { exact: true }).getByRole("button", { name: cribbageAnswerLabel(id, question), exact: true });
  await choice.click();
  if (openPoints) {
    await page.getByRole("button", { name: "Open Cribbage points sheet", exact: true }).click();
    const sheet = page.getByRole("dialog", { name: "Cribbage points sheet", exact: true });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole("button", { name: "Close points sheet", exact: true })).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);
    await expect(choice).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  await expect(page.locator(".outcome")).toHaveText(good ? "Good" : "Risky");
}
async function answer(page: Page, decision: ReviewDecision, good = true, openPoints = false) {
  const q = cribbageReviewStep(decision.action, decision.position).question;
  await expect(page.getByText("Worked example", { exact: true })).toHaveCount(0);
  await expect(page.locator(".explanation")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Cribbage scoring breakdown", exact: true })).toHaveCount(0);
  for (const group of cribbageExerciseGroups(q)) {
    const cards = group.preserveOrder ? group.cards : sortCardsForDisplay(group.cards, compareCribbageCardsForDisplay);
    if (q.kind === "peg-choice" && group.label === "Your remaining cards") {
      expect(await page.getByLabel(group.label, { exact: true }).getByRole("button").evaluateAll(buttons => buttons.map(button => button.getAttribute("aria-label")))).toEqual(cards.map(formatCardLabel));
      continue;
    }
    expect(await page.getByLabel("Cribbage exercise position", { exact: true }).getByLabel(group.label, { exact: true }).locator("img")
      .evaluateAll(images => images.map(image => image.getAttribute("alt")))).toEqual(cards.map(formatCardLabel));
  }
  await choose(page, q, good, openPoints);
  if (q.kind === "count") await expect(page.getByRole("region", { name: "Cribbage scoring breakdown", exact: true })).toContainText(`${cribbageQuestionAnswer(q)} points`);
  await expect(page.getByRole("button", { name: "Try another example", exact: true })).toHaveCount(0);
}
async function next(page: Page, last: boolean) {
  const button = page.getByRole("button", { name: last ? "Finish review" : "Next decision", exact: true });
  await expect(button).toBeInViewport({ ratio: 1 });
  await button.click();
}
test("Cribbage scoring-play review uses the same playable cards and outcome", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const evidence = { "cribbage-peg-choice": weak };
  await seed(page, evidence);
  const before = await stored(page), plan = planFor(evidence);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  for (const [index, decision] of plan.entries()) {
    await answer(page, decision, true, index === 0);
    await expect(page.getByLabel("Your remaining cards", { exact: true }).locator(".played")).toHaveCount(1);
    await expect(page.getByLabel("Pegging outcome")).not.toContainText("Points earned—");
    await next(page, index === plan.length - 1);
  }
  expect((await stored(page)).saved).toBe(before.saved);
});
async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const actions = (await page.locator(".table-play-panel > .action-row").boundingBox())!;
  const choices = (await page.locator(".table-play-panel > .choices").boundingBox())!;
  const guidance = (await page.locator(".coach-feedback").boundingBox())!;
  expect(guidance.y + guidance.height).toBeLessThanOrEqual(choices.y + 1);
  expect(choices.y + choices.height).toBeLessThanOrEqual(actions.y + 1);
  await expect.poll(() => page.locator("img").evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
}

for (const size of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`Cribbage mixed review fits ${size.width}px with a points sheet, stable cards and ordered recaps`, async ({ page }, info) => {
    await page.setViewportSize(size);
    const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
    const evidence = { "cribbage-pegging": weak, "cribbage-go": weak, "cribbage-hand": weak, "hearts-object": weak };
    await seed(page, evidence);
    const before = await stored(page), plan = planFor(evidence);
    await expect(page.getByRole("button", { name: "Continue lesson", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of plan.entries()) {
      await expect(page.locator(".contract-status")).toContainText(`${index + 1} of 5`);
      const position = page.getByLabel("Cribbage exercise position", { exact: true });
      const beforePosition = (await position.boundingBox())!;
      await fits(page); await answer(page, decision, index !== 1, index === 0); await fits(page);
      const afterPosition = (await position.boundingBox())!;
      expect(afterPosition.y).toBeCloseTo(beforePosition.y, 0);
      expect(afterPosition.height).toBeCloseTo(beforePosition.height, 0);
      await expect(page.getByRole("button", { name: index === 4 ? "Finish review" : "Next decision", exact: true })).toBeInViewport({ ratio: 1 });
      if (index < 3) await page.screenshot({ path: info.outputPath(`cribbage-review-${decision.action}.png`) });
      await next(page, index === 4);
    }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    await expect(page.getByLabel("Learning summary")).toContainText("4 of 5 decisions matched");
    const after = await stored(page);
    expect(after).toMatchObject({ progress: before.progress, history: before.history, saved: before.saved });
    expect(after.evidence["cribbage-pegging"]).toEqual({ ...weak, review: { attempts: 1, correct: 2, total: 2, nextPosition: 2 } });
    expect(after.evidence["hearts-object"]).toEqual(weak);
    await page.getByText("Review decisions", { exact: true }).click();
    const recap = page.locator(".decision-review").nth(1);
    await recap.locator("summary").click();
    expect(await recap.getByRole("group", { name: "Already played", exact: true }).locator("img").evaluateAll(images => images.map(image => image.getAttribute("alt"))))
      .toEqual(cribbageExerciseGroups(cribbageReviewStep("go", 0).question)[0].cards.map(formatCardLabel));
    const counted = page.locator(".decision-review").nth(2);
    await counted.locator("summary").click();
    const hand = cribbageExerciseGroups(cribbageReviewStep("hand", 0).question)[0].cards;
    expect(await counted.getByRole("group", { name: "Kept hand", exact: true }).locator("img").evaluateAll(images => images.map(image => image.getAttribute("alt"))))
      .toEqual(sortCardsForDisplay(hand, compareCribbageCardsForDisplay).map(formatCardLabel));
    await expect(counted.getByRole("group", { name: "Starter", exact: true }).locator("img")).toHaveCount(1);
    await expect(counted.getByRole("region", { name: "Cribbage scoring breakdown", exact: true })).toBeVisible();
    await page.screenshot({ path: info.outputPath("cribbage-review-result.png"), fullPage: true });
    await page.getByRole("button", { name: "More review", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("1 of 3");
    await expect(page.getByRole("heading", { name: "Finish a count", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    expect(await stored(page)).toEqual(after);
    expect(errors).toEqual([]);
  });
}

for (const topic of cribbageTopics) {
  test(`${topic.title} review completes three independent decisions without lesson credit`, async ({ page }) => {
    const evidence = { [topic.id]: weak };
    await seed(page, evidence);
    const before = await stored(page);
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of planFor(evidence).entries()) { await answer(page, decision); await next(page, index === 2); }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    await expect(page.getByRole("button", { name: "More review", exact: true })).toHaveCount(0);
    const after = await stored(page);
    expect(after.evidence[topic.id]).toEqual({ ...weak, review: { attempts: 1, correct: 3, total: 3, nextPosition: 3 } });
    expect(after).toMatchObject({ progress: before.progress, history: before.history, saved: before.saved });
    await page.getByRole("button", { name: "Go to Play", exact: true }).click();
    await expect(page.getByRole("button", { name: "Continue Cribbage", exact: true })).toBeVisible();
  });
}

test("Cribbage review respects clean and legacy results, abandonment, reload and scoped reset", async ({ page }) => {
  const evidence = { "cribbage-values": { ...weak, correct: 3 }, "cribbage-pegging": weak, "hearts-object": weak };
  await seed(page, evidence, [...cribbageTopics.map(topic => topic.id), "cribbage-peg-fifteen"]);
  const before = await stored(page), plan = planFor({ "cribbage-pegging": weak });
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  await answer(page, plan[0]); await next(page, false);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  expect(await stored(page)).toEqual(before);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  for (const [index, decision] of plan.entries()) { await answer(page, decision); await next(page, index === 2); }
  await page.reload();
  await expect(page.getByLabel("Cribbage progress", { exact: true })).toContainText(`${cribbageDef.learnSteps.length} / ${cribbageDef.learnSteps.length} complete`);
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Reset lessons", exact: true }).click();
  const after = await stored(page);
  expect(after.evidence).toEqual({ "hearts-object": weak });
  expect(after).toMatchObject({ history: before.history, saved: before.saved });
});

test("a missed Cribbage lesson offers independent review without seeded evidence", async ({ page }) => {
  await page.goto(learn);
  await page.locator('[data-skill="cribbage-pegging"] .lesson-topic').click();
  for (const [index, step] of cribbageLearningSteps("pegging").entries()) {
    await choose(page, step.question, index !== 0);
    if (index === 0) {
      await page.getByRole("button", { name: "Next decision", exact: true }).click();
      await choose(page, step.followUp!.question);
    }
    await page.getByRole("button", { name: index === 2 ? "Finish topic" : "Next decision", exact: true }).click();
  }
  await page.goto(learn);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  await expect(page.getByLabel("Cribbage exercise", { exact: true })).toBeVisible();
  await expect(page.locator(".contract-status")).toContainText("1 of 3");
  await expect(page.getByText("Worked example", { exact: true })).toHaveCount(0);
});
