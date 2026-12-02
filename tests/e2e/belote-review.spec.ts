import { expect, test, type Page } from "@playwright/test";
import { beloteDef, beloteTopics } from "../../src/games/belote";
import { beloteReviewAdapter, beloteReviewStep } from "../../src/lessons/belote/review";
import { beloteLearningSteps, beloteAnswerChoices } from "../../src/lessons/belote/exercises";
import { evaluateBeloteAnswer } from "../../src/domain/beloteLearning";
import { planLearningReview, type ReviewDecision } from "../../src/domain/learningReview";
import type { LearningEvidence } from "../../src/domain/learningEvidence";
import { createBeloteSession } from "../../src/domain/beloteSession";
import { beloteSaveKey, saveBeloteSession } from "../../src/persistence/beloteSave";
import { compareBeloteCards } from "../../src/presentation/beloteDisplay";
import { formatCardLabel } from "../../src/presentation/cardDisplay";

const evidenceKey = "barbu.learningEvidence.v1", progressKey = "barbu.courseProgress.v1", weak = { attempts: 2, correct: 1, total: 3 };
async function open(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Open Belote", exact: true }).click();
}
async function seed(page: Page, evidence: LearningEvidence, completed = Object.keys(evidence)) {
  const saved = saveBeloteSession(createBeloteSession(7), "2026-11-28T12:00:00Z");
  await page.addInitScript(({ evidence, completed, saved, evidenceKey, progressKey, key }) => {
    if (localStorage.getItem("belote-review-test")) return;
    localStorage.setItem("belote-review-test", "1");
    localStorage.setItem(evidenceKey, JSON.stringify({ version: 1, skills: evidence }));
    localStorage.setItem(progressKey, JSON.stringify(Object.fromEntries(completed.map(id => [id, true]))));
    localStorage.setItem(key, JSON.stringify(saved));
  }, { evidence, completed, saved, evidenceKey, progressKey, key: beloteSaveKey });
  await open(page);
}
async function stored(page: Page) {
  return page.evaluate(({ evidenceKey, progressKey, key }) => ({
    evidence: JSON.parse(localStorage.getItem(evidenceKey)!).skills, progress: localStorage.getItem(progressKey),
    history: localStorage.getItem("barbu.playHistory.v1"), saved: localStorage.getItem(key)
  }), { evidenceKey, progressKey, key: beloteSaveKey });
}
function planFor(evidence: LearningEvidence) {
  return planLearningReview(beloteTopics.map(topic => ({ ...topic, positions: beloteReviewAdapter.positions[topic.action] })), evidence,
    Object.fromEntries(Object.keys(evidence).map(id => [id, true])));
}
async function choose(page: Page, question: ReturnType<typeof beloteReviewStep>["question"], good = true) {
  const choice = beloteAnswerChoices(question).find(choice => evaluateBeloteAnswer(question, choice.id).good === good)!;
  const hand = page.getByLabel("Your Belote exercise hand", { exact: true });
  const cards = [...question.hand].sort(compareBeloteCards(question.trump));
  if (question.kind === "rank" || question.kind === "play") {
    expect(await hand.getByRole("button").evaluateAll(buttons => buttons.map(button => button.getAttribute("aria-label"))))
      .toEqual(cards.map(card => `${card.rank} ${card.suit}`));
    const card = question.hand.find(card => card.id === choice.id)!;
    await hand.getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
  } else {
    if (cards.length) expect(await hand.locator("img").evaluateAll(images => images.map(image => image.getAttribute("alt")))).toEqual(cards.map(formatCardLabel));
    await page.getByLabel("Belote answer choices", { exact: true }).getByRole("button", { name: choice.label, exact: true }).click();
  }
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  const result = evaluateBeloteAnswer(question, choice.id);
  await expect(page.locator(".outcome")).toHaveText(result.good ? "Good" : result.illegal ? "Illegal" : "Risky");
}
async function answer(page: Page, decision: ReviewDecision, good = true) {
  await expect(page.getByText("Worked example", { exact: true })).toHaveCount(0);
  await expect(page.locator(".explanation")).toHaveCount(0);
  await choose(page, beloteReviewStep(decision.action, decision.position).question, good);
  await expect(page.getByRole("button", { name: "Try another example", exact: true })).toHaveCount(0);
}
async function next(page: Page, last: boolean) {
  const button = page.getByRole("button", { name: last ? "Finish review" : "Next decision", exact: true });
  await expect(button).toBeInViewport({ ratio: 1 });
  await button.click();
}
async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const action = (await page.locator(".table-play-panel > .action-row").boundingBox())!;
  const handRegion = page.getByLabel("Your Belote exercise hand", { exact: true });
  const hand = await handRegion.count() ? await handRegion.boundingBox() : null;
  if (hand) {
    expect(hand.y + hand.height).toBeLessThanOrEqual(action.y + 1);
    const coach = (await page.locator(".coach-feedback").boundingBox())!;
    expect(coach.y + coach.height).toBeLessThanOrEqual(hand.y + 1);
  }
  await expect.poll(() => page.locator("img").evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
}

for (const size of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`Belote mixed review fits ${size.width}px with stable positions and trump-aware recaps`, async ({ page }, info) => {
    await page.setViewportSize(size);
    const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
    const evidence = { "belote-first-trick": weak, "belote-values": weak, "belote-taking": weak, "hearts-object": weak };
    await seed(page, evidence);
    const before = await stored(page), plan = planFor(evidence);
    await expect(page.getByRole("button", { name: "Continue lesson", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of plan.entries()) {
      await expect(page.locator(".contract-status")).toContainText(`${index + 1} of 5`);
      const region = page.locator(decision.action === "first-trick" ? ".play-board-region" : ".position-facts");
      const beforePosition = (await region.boundingBox())!;
      await fits(page); await answer(page, decision, index !== 1); await fits(page);
      const afterPosition = (await region.boundingBox())!;
      expect(afterPosition.y).toBeCloseTo(beforePosition.y, 0);
      expect(afterPosition.height).toBeCloseTo(beforePosition.height, 0);
      if (decision.action === "first-trick") await expect(page.getByLabel("Belote exercise table", { exact: true }).locator("img")).toHaveCount(4);
      await expect(page.getByRole("button", { name: index === 4 ? "Finish review" : "Next decision", exact: true })).toBeInViewport({ ratio: 1 });
      if (index < 3) await page.screenshot({ path: info.outputPath(`belote-review-${decision.action}.png`) });
      await next(page, index === 4);
    }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    await expect(page.getByLabel("Learning summary")).toContainText("4 of 5 decisions matched");
    const after = await stored(page);
    expect(after).toMatchObject({ progress: before.progress, history: before.history, saved: before.saved });
    expect(after.evidence["belote-first-trick"]).toEqual({ ...weak, review: { attempts: 1, correct: 2, total: 2, nextPosition: 2 } });
    expect(after.evidence["hearts-object"]).toEqual(weak);
    await page.getByText("Review decisions", { exact: true }).click();
    const recap = page.locator(".decision-review").nth(4);
    await recap.locator("summary").click();
    const q = beloteReviewStep("values", 1).question;
    expect(await recap.getByRole("group", { name: "Cards shown", exact: true }).locator("img").evaluateAll(images => images.map(image => image.getAttribute("alt"))))
      .toEqual([...q.hand].sort(compareBeloteCards(q.trump)).map(formatCardLabel));
    await page.screenshot({ path: info.outputPath("belote-review-result.png"), fullPage: true });
    await page.getByRole("button", { name: "More review", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("1 of 3");
    await expect(page.getByRole("heading", { name: "Read ranks and points", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    expect(await stored(page)).toEqual(after);
    expect(errors).toEqual([]);
  });
}

for (const topic of beloteTopics) {
  test(`${topic.title} review completes three independent decisions without lesson credit`, async ({ page }) => {
    const evidence = { [topic.id]: weak };
    await seed(page, evidence);
    const before = await stored(page);
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of planFor(evidence).entries()) {
      const q = beloteReviewStep(decision.action, decision.position).question;
      await answer(page, decision);
      if (q.kind === "play") await expect(page.getByLabel("Belote exercise table", { exact: true }).locator("img")).toHaveCount(q.trick.length);
      await next(page, index === 2);
    }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    await expect(page.getByRole("button", { name: "More review", exact: true })).toHaveCount(0);
    const after = await stored(page);
    expect(after.evidence[topic.id]).toEqual({ ...weak, review: { attempts: 1, correct: 3, total: 3, nextPosition: 3 } });
    expect(after).toMatchObject({ progress: before.progress, history: before.history, saved: before.saved });
    await page.getByRole("button", { name: "Go to Play", exact: true }).click();
    await expect(page.getByRole("button", { name: "Continue Belote", exact: true })).toBeVisible();
  });
}

test("Belote review respects clean and legacy results, abandonment, reload and scoped reset", async ({ page }) => {
  const evidence = { "belote-values": { ...weak, correct: 3 }, "belote-follow": weak, "hearts-object": weak };
  await seed(page, evidence, [...beloteTopics.map(topic => topic.id), "belote-two-tens"]);
  const before = await stored(page), plan = planFor({ "belote-follow": weak });
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  await answer(page, plan[0]); await next(page, false);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  expect(await stored(page)).toEqual(before);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  for (const [index, decision] of plan.entries()) { await answer(page, decision); await next(page, index === 2); }
  await open(page);
  await expect(page.getByLabel("Belote progress", { exact: true })).toContainText(`${beloteDef.learnSteps.length} / ${beloteDef.learnSteps.length} complete`);
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Reset lessons", exact: true }).click();
  const after = await stored(page);
  expect(after.evidence).toEqual({ "hearts-object": weak });
  expect(after).toMatchObject({ history: before.history, saved: before.saved });
});

test("a missed Belote lesson offers review without requiring pre-seeded evidence", async ({ page }) => {
  await open(page);
  await page.locator('[data-skill="belote-values"] .lesson-topic').click();
  for (const [index, step] of beloteLearningSteps("values").entries()) {
    await choose(page, step.question, index !== 0);
    if (index === 0) {
      await page.getByRole("button", { name: "Try another example", exact: true }).click();
      await choose(page, step.followUp!.question);
    }
    await page.getByRole("button", { name: index === 2 ? "Finish topic" : "Next decision", exact: true }).click();
  }
  await open(page);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  await expect(page.getByLabel("Belote exercise", { exact: true })).toBeVisible();
  await expect(page.locator(".contract-status")).toContainText("1 of 3");
  await expect(page.getByText("Worked example", { exact: true })).toHaveCount(0);
});
