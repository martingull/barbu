import { expect, test, type Page } from "@playwright/test";
import { heartsDef } from "../../src/games/hearts";
import { createHeartsSession } from "../../src/domain/heartsSession";
import { heartsSaveKey, saveHeartsSession } from "../../src/persistence/heartsSave";
import { createGinSession } from "../../src/domain/ginRummySession";
import { ginSaveKey, saveGinSession } from "../../src/persistence/ginRummySave";
import { ginReviewStep } from "../../src/lessons/gin-rummy/review";
import { ginExerciseChoices, ginExerciseAnswer, ginSelectsCard } from "../../src/lessons/gin-rummy/exercises";
import { defaultGinSettings } from "../../src/domain/ginRummyRules";
import type { LearningEvidence } from "../../src/domain/learningEvidence";
import { whistDef } from "../../src/games/whist";
import { createWhistSession } from "../../src/domain/whistSession";
import { saveWhistSession, whistSaveKey } from "../../src/persistence/whistSave";
import { whistReviewAdapter } from "../../src/lessons/whist/review";
import { planLearningReview, type ReviewDecision } from "../../src/domain/learningReview";
import { drillDecision } from "../../src/lessons/drillDecision";

const evidenceKey = "barbu.learningEvidence.v1", progressKey = "barbu.courseProgress.v1";
const weak = { attempts: 2, correct: 1, total: 3 };
async function seed(page: Page, evidence: LearningEvidence, completed = Object.keys(evidence)) {
  const saves = {
    [heartsSaveKey]: saveHeartsSession(createHeartsSession(3), "2026-11-28T12:00:00Z"),
    [ginSaveKey]: saveGinSession(createGinSession(7), "2026-11-28T12:00:00Z"),
    [whistSaveKey]: saveWhistSession(createWhistSession(8, "rubber"), "2026-11-28T12:00:00Z")
  };
  await page.addInitScript(({ evidence, completed, saves, evidenceKey, progressKey }) => {
    if (localStorage.getItem("review-test-initialised")) return;
    localStorage.setItem("review-test-initialised", "1");
    localStorage.setItem(evidenceKey, JSON.stringify({ version: 1, skills: evidence }));
    localStorage.setItem(progressKey, JSON.stringify(Object.fromEntries(completed.map(id => [id, true]))));
    localStorage.setItem("barbu.practiceSeed.v1", "0");
    for (const [key, value] of Object.entries(saves)) localStorage.setItem(key, JSON.stringify(value));
  }, { evidence, completed, saves, evidenceKey, progressKey });
}
async function openLearn(page: Page, game = "Hearts") {
  await page.goto("/");
  await page.getByRole("button", { name: `Open ${game}`, exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
}
async function stored(page: Page) {
  return page.evaluate(({ evidenceKey, progressKey, keys }) => ({
    evidence: JSON.parse(localStorage.getItem(evidenceKey)!).skills,
    progress: localStorage.getItem(progressKey), saves: keys.map(key => localStorage.getItem(key)), history: localStorage.getItem("barbu.playHistory.v1")
  }), { evidenceKey, progressKey, keys: [heartsSaveKey, ginSaveKey, whistSaveKey] });
}
async function finishDecision(page: Page, last: boolean) {
  const button = page.getByRole("button", { name: last ? "Finish review" : "Next decision", exact: true });
  await expect(button).toBeInViewport({ ratio: 1 });
  await button.click();
}

test("review is absent for clean results and unscored legacy completions", async ({ page }) => {
  await seed(page, { "hearts-object": { ...weak, correct: 3 }, "contract-no-tricks": { ...weak, correct: 3 } }, ["hearts-object", "hearts-avoid", "contract-no-tricks", "contract-domino"]);
  await openLearn(page);
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
  await openLearn(page, "Gin Rummy");
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
  await openLearn(page, "Barbu");
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
});

for (const size of [{ width: 320, height: 568 }, { width: 393, height: 852 }]) {
  test(`Hearts review fits ${size.width}x${size.height}, completes once and preserves progress and games`, async ({ page }, info) => {
    await page.setViewportSize(size);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await seed(page, { "hearts-object": weak, "whist-object": weak }, ["hearts-object", "whist-object"]);
    await openLearn(page);
    const before = await stored(page);
    await expect(page.getByRole("button", { name: "Continue lesson", exact: true })).toBeVisible();
    await expect(page.getByLabel("Personalised review")).toContainText("5 decisions");
    await page.screenshot({ path: info.outputPath("review-entry.png"), fullPage: true });
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, card] of ["3 D", "J S", "10 S", "3 D", "3 C"].entries()) {
      await expect(page.locator(".contract-status")).toContainText(`Decision ${index + 1} of 5`);
      await expect(page.getByText("Worked example", { exact: true })).toHaveCount(0);
      const board = (await page.locator(".play-board-region").boundingBox())!;
      await page.getByLabel(/Your drill hand|Which card won/).getByRole("button", { name: card, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.locator(".outcome")).toHaveText("Good");
      const after = (await page.locator(".play-board-region").boundingBox())!;
      expect(Math.abs(after.height - board.height)).toBeLessThanOrEqual(1);
      expect(Math.abs(after.y - board.y)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (index === 0) await page.screenshot({ path: info.outputPath("review-feedback.png") });
      await finishDecision(page, index === 4);
    }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    await expect(page.getByLabel("Skills reviewed")).toContainText("5 / 5 matched the goal");
    await page.getByText("Review decisions", { exact: true }).click();
    await expect(page.locator(".decision-review")).toHaveCount(5);
    const after = await stored(page);
    expect(after.progress).toBe(before.progress);
    expect(after.saves).toEqual(before.saves);
    expect(after.evidence["whist-object"]).toEqual(weak);
    expect(after.evidence["hearts-object"]).toEqual({ ...weak, review: { attempts: 1, correct: 5, total: 5, nextPosition: 5 } });
    await page.screenshot({ path: info.outputPath("review-complete.png"), fullPage: true });
    await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
    await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
    await expect(page.locator('[data-skill="hearts-object"]')).toContainText("Reviewed");
    await page.reload();
    await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    expect((await stored(page)).evidence["hearts-object"].review.attempts).toBe(1);
    await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test("abandoning a mixed Hearts passing/card review records nothing", async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await seed(page, { "hearts-pass": { ...weak, correct: 0 }, "hearts-avoid": weak });
  await openLearn(page);
  const before = await stored(page);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  const hand = page.getByLabel("Your Hearts pass practice hand");
  await expect(hand.getByRole("button")).toHaveCount(13);
  for (let index = 0; index < 3; index++) await hand.getByRole("button").nth(index).click();
  await page.getByRole("button", { name: "Check pass", exact: true }).click();
  await page.screenshot({ path: info.outputPath("review-passing.png") });
  await finishDecision(page, false);
  await expect(page.locator(".contract-status")).toContainText("Decision 2 of 5");
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  expect(await stored(page)).toEqual(before);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  await expect(hand.locator('[aria-pressed="true"]')).toHaveCount(0);
});

test("Gin review mixes weak topics with fresh positions and keeps missed goals available", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await seed(page, { "gin-deadwood": { ...weak, correct: 0 }, "gin-knock": weak });
  await openLearn(page, "Gin Rummy");
  const before = await stored(page);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  const actions = ["deadwood", "knock", "deadwood", "knock", "deadwood"];
  for (let index = 0; index < actions.length; index++) {
    const action = actions[index], position = Math.floor(index / 2), step = ginReviewStep(action, position, defaultGinSettings);
    const choice = ginExerciseChoices(action, step).find(choice => ginExerciseAnswer(action, step, choice.id).good === (index !== 0))!;
    await expect(page.locator(".contract-status")).toContainText(`${index + 1} of 5`);
    await page.getByRole("button", { name: choice.label, exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await expect(page.getByRole("button", { name: "Try another example", exact: true })).toHaveCount(0);
    await expect(page.locator(".explanation")).toContainText(/deadwood|unmatched|knock/);
    if (index === 0) await page.screenshot({ path: info.outputPath("gin-review-feedback.png") });
    await finishDecision(page, index === 4);
  }
  await expect(page.getByRole("status")).toHaveText("Review complete.");
  const after = await stored(page);
  expect(after.progress).toBe(before.progress);
  expect(after.saves).toEqual(before.saves);
  expect(after.evidence["gin-deadwood"].review).toMatchObject({ correct: 2, total: 3 });
  expect(after.evidence["gin-knock"].review).toMatchObject({ correct: 2, total: 2 });
  await page.getByRole("button", { name: "More review", exact: true }).click();
  await expect(page.locator(".contract-status")).toContainText("1 of 3");
});

test("Gin turn review presents each stage independently without replaying a saved hand", async ({ page }) => {
  await seed(page, { "gin-turn": weak });
  await openLearn(page, "Gin Rummy");
  const before = await stored(page);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  for (let index = 0; index < 3; index++) {
    const step = ginReviewStep("turn", index, defaultGinSettings);
    const choice = ginExerciseChoices("turn", step).find(choice => ginExerciseAnswer("turn", step, choice.id).good)!;
    if (ginSelectsCard("turn", step)) {
      const card = step.hand.find(card => card.id === choice.id)!;
      await page.getByLabel("Your Gin Rummy exercise hand").getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
    } else await page.getByRole("button", { name: choice.label, exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await finishDecision(page, index === 2);
  }
  await expect(page.getByRole("status")).toHaveText("Review complete.");
  expect((await stored(page)).saves).toEqual(before.saves);
});

test("review remains usable when evidence cannot be persisted", async ({ page }) => {
  await seed(page, { "gin-deadwood": weak });
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "barbu.learningEvidence.v1" && localStorage.getItem(key)) throw Error("storage unavailable");
      return set.call(this, key, value);
    };
  });
  await openLearn(page, "Gin Rummy");
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  for (let index = 0; index < 3; index++) {
    const step = ginReviewStep("deadwood", index, defaultGinSettings);
    const choice = ginExerciseChoices("deadwood", step).find(choice => ginExerciseAnswer("deadwood", step, choice.id).good)!;
    await page.getByRole("button", { name: choice.label, exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await finishDecision(page, index === 2);
  }
  await expect(page.getByRole("status")).toHaveText("Review complete.");
  await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
});

test("reset clears review evidence without affecting other games", async ({ page }) => {
  await seed(page, { "hearts-object": { ...weak, review: { attempts: 1, correct: 0, total: 3, nextPosition: 3 } }, "whist-object": weak },
    [...heartsDef.learnSteps.map(step => step.id), "whist-object"]);
  await openLearn(page);
  const before = await stored(page);
  await page.getByRole("button", { name: "Reset lessons", exact: true }).click();
  const after = await stored(page);
  expect(after.evidence).toEqual({ "whist-object": weak });
  expect(after.saves).toEqual(before.saves);
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
});

const whistSkills = whistDef.learnSteps.map(step => ({ id: step.id, title: step.title, action: step.action, positions: whistReviewAdapter.positions[step.action] ?? 0 }));
async function answerWhistReview(page: Page, decision: ReviewDecision, correct = true) {
  const exercise = whistReviewAdapter.load(decision, 0);
  if (!("trick" in exercise)) throw Error("Whist review needs a card decision.");
  const card = exercise.trick.hand.find(card => drillDecision(exercise, card).result.clean === correct)!;
  await page.getByLabel(exercise.handLabel ?? "Your drill hand", { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
}

for (const size of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`Whist mixed review fits ${size.width}, rotates missed goals and preserves lessons and rubber saves`, async ({ page }, info) => {
    await page.setViewportSize(size);
    const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
    const evidence = { "whist-object": { ...weak, correct: 0 }, "whist-opening-lead": weak,
      "whist-odd-tricks": { ...weak, correct: 2 }, "gin-deadwood": weak };
    await seed(page, evidence); await openLearn(page, "Whist");
    const before = await stored(page);
    const plan = planLearningReview(whistSkills, evidence, Object.fromEntries(Object.keys(evidence).map(id => [id, true])));
    await expect(page.getByRole("button", { name: "Continue lesson", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of plan.entries()) {
      await expect(page.locator(".contract-status")).toContainText(`Decision ${index + 1} of 5`);
      await expect(page.getByText("Worked example", { exact: true })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeInViewport({ ratio: 1 });
      const board = (await page.locator(".play-board-region").boundingBox())!;
      const table = page.getByLabel("Drill card table", { exact: true });
      const tableBefore = decision.action === "object" ? await table.innerHTML() : null;
      if (decision.action === "lead") await expect(table.locator("img")).toHaveCount(0);
      await answerWhistReview(page, decision, index !== 0);
      await expect(page.getByRole("button", { name: "Try another example", exact: true })).toHaveCount(0);
      await expect(page.getByRole("button", { name: index === plan.length - 1 ? "Finish review" : "Next decision", exact: true })).toBeInViewport({ ratio: 1 });
      await expect.poll(() => page.locator("img.card-face").evaluateAll(images => images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
      expect((await page.locator(".play-board-region").boundingBox())!.height).toBeCloseTo(board.height, 0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (tableBefore !== null) expect(await table.innerHTML()).toBe(tableBefore);
      if (decision.action === "lead") { await expect(table.locator("img")).toHaveCount(0); await expect(page.getByLabel("Whist decision breakdown", { exact: true })).toContainText("Convention"); }
      if (decision.action === "odd") await expect(page.getByLabel("Whist decision breakdown", { exact: true })).toContainText("points above six");
      if (index < 3) await page.screenshot({ path: info.outputPath(`whist-review-${size.width}-${decision.action}.png`) });
      await finishDecision(page, index === plan.length - 1);
    }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    const after = await stored(page);
    expect(after.progress).toBe(before.progress); expect(after.saves).toEqual(before.saves); expect(after.history).toBe(before.history);
    expect(after.evidence["gin-deadwood"]).toEqual(weak);
    expect(after.evidence["whist-object"]).toEqual({ ...evidence["whist-object"], review: { attempts: 1, correct: 1, total: 2, nextPosition: 2 } });
    expect(after.evidence["whist-opening-lead"].review).toMatchObject({ correct: 2, total: 2 });
    await page.getByText("Review decisions", { exact: true }).click();
    await expect(page.locator(".decision-review")).toHaveCount(5);
    await page.getByRole("button", { name: "More review", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("Decision 1 of 3");
    const next = planLearningReview(whistSkills, after.evidence, JSON.parse(after.progress!));
    expect(next.map(decision => decision.position)).toEqual([2, 0, 1]);
    await answerWhistReview(page, next[0]);
    await finishDecision(page, false);
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    expect(await stored(page)).toEqual(after);
    await openLearn(page, "Whist");
    expect((await stored(page)).evidence).toEqual(after.evidence);
    expect(errors).toEqual([]);
  });
}

for (const action of ["follow", "trump", "third", "return"]) {
  test(`a clean Whist ${action} review clears only its recommendation`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    const topic = whistDef.learnSteps.find(step => step.action === action)!;
    const evidence = { [topic.id]: weak, "gin-deadwood": weak };
    await seed(page, evidence); await openLearn(page, "Whist");
    const before = await stored(page);
    const plan = planLearningReview(whistSkills, evidence, { [topic.id]: true });
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of plan.entries()) { await answerWhistReview(page, decision); await finishDecision(page, index === plan.length - 1); }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
    await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
    await expect(page.locator(`[data-skill="${topic.id}"]`)).toContainText("Review 3/3");
    const after = await stored(page);
    expect(after.progress).toBe(before.progress); expect(after.saves).toEqual(before.saves); expect(after.history).toBe(before.history);
    expect(after.evidence[topic.id]).toEqual({ ...weak, review: { attempts: 1, correct: 3, total: 3, nextPosition: 3 } });
    await openLearn(page, "Whist");
    await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
  });
}

test("abandoned Whist review records nothing and a finished review can open Play without resuming a match", async ({ page }) => {
  const evidence = { "whist-follow-suit": weak };
  await seed(page, evidence); await openLearn(page, "Whist");
  const before = await stored(page);
  const plan = planLearningReview(whistSkills, evidence, { "whist-follow-suit": true });
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  await answerWhistReview(page, plan[0]); await finishDecision(page, false);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  expect(await stored(page)).toEqual(before);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeDisabled();
  for (const [index, decision] of plan.entries()) { await answerWhistReview(page, decision); await finishDecision(page, index === plan.length - 1); }
  await page.getByRole("button", { name: "Go to Play", exact: true }).click();
  await expect(page.getByRole("button", { name: "Continue Whist", exact: true })).toBeVisible();
  expect((await stored(page)).saves).toEqual(before.saves);
});

test("Whist legacy completion and clean evidence do not invent review, and reset preserves other games", async ({ page }) => {
  await seed(page, { "whist-object": { ...weak, correct: 3 }, "gin-deadwood": weak }, [...whistDef.learnSteps.map(step => step.id), "gin-deadwood"]);
  await openLearn(page, "Whist");
  const before = await stored(page);
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Reset lessons", exact: true }).click();
  const after = await stored(page);
  expect(after.evidence).toEqual({ "gin-deadwood": weak });
  expect(after.saves).toEqual(before.saves); expect(after.history).toBe(before.history);
});
