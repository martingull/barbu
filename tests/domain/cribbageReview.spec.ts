import { expect, test } from "@playwright/test";
import { cribbageTopics } from "../../src/games/cribbage";
import { cribbageReviewAdapter, cribbageReviewStep } from "../../src/lessons/cribbage/review";
import { cribbageLearningSteps, cribbageExerciseGroups, cribbageExplanation, cribbagePegArithmetic } from "../../src/lessons/cribbage/exercises";
import { cribbageQuestionAnswer, cribbageQuestionChoices, cribbageQuestionCount } from "../../src/domain/cribbageLearning";
import { cribbageCards, countCribbagePeg, suggestCribbageDiscard } from "../../src/domain/cribbage";
import { createLearningSession, checkLearningAnswer, advanceLearningSession } from "../../src/domain/learningSession";
import { planLearningReview, recordLearningReview } from "../../src/domain/learningReview";

const weak = { attempts: 2, correct: 1, total: 3 };
test("Cribbage review reuses all 24 companions without advance hints, follow-ups or new scoring", () => {
  expect(Object.keys(cribbageReviewAdapter.positions)).toEqual(cribbageTopics.map(topic => topic.action));
  for (const topic of cribbageTopics) {
    const originals = cribbageLearningSteps(topic.action), before = structuredClone(originals);
    for (let position = 0; position < 3; position++) {
      const decision = { skillId: topic.id, title: topic.title, action: topic.action, position, lessonAttempt: 2, reviewAttempt: 0 };
      expect(cribbageReviewAdapter.load(decision, 19)).toEqual({ seed: 19, position });
      const step = cribbageReviewStep(topic.action, position), companion = originals[position].followUp!;
      expect(step).toEqual({ ...companion, teaching: { stage: "independent" }, followUp: undefined });
      expect(step.question).not.toEqual(originals[position].question);
      expect(cribbageQuestionAnswer(step.question)).toBe(cribbageQuestionAnswer(companion.question));
      expect(cribbageQuestionChoices(step.question)).toEqual(cribbageQuestionChoices(companion.question));
      expect(cribbageQuestionChoices(step.question)).toContain(cribbageQuestionAnswer(step.question));
      expect(cribbageExplanation(step.question)).toBe(cribbageExplanation(companion.question));
      expect(cribbagePegArithmetic(step.question)).toEqual(cribbagePegArithmetic(companion.question));
      const session = checkLearningAnswer(createLearningSession<typeof step, { clean: boolean }, object>([step]), { clean: false }, {});
      expect(advanceLearningSession(session).phase).toBe("complete");
    }
    expect(originals).toEqual(before);
  }
});

test("Cribbage review keeps pegging chronology, combinations and go separate from the running count", () => {
  expect([0, 1, 2].map(position => cribbageQuestionAnswer(cribbageReviewStep("pegging", position).question))).toEqual(["2", "6", "5"]);
  expect([0, 1, 2].map(position => cribbageQuestionAnswer(cribbageReviewStep("go", position).question))).toEqual(["2", "1", "1"]);
  const q = cribbageReviewStep("pegging", 2).question;
  if (q.kind !== "peg") throw Error("Expected a pegging question.");
  expect(countCribbagePeg(q.run, q.card).total).toBe(15);
  expect(cribbageExerciseGroups(q)).toEqual([
    { label: "Already played", cards: cribbageCards(["6C", "4D"]), preserveOrder: true },
    { label: "You play", cards: cribbageCards(["5S"]), preserveOrder: true }
  ]);
  expect(cribbageExplanation(q)).toContain("not your score");
  expect(cribbageExplanation(cribbageReviewStep("go", 0).question)).toContain("no extra last-card point");
});

test("Cribbage review distinguishes hand and crib flushes, a 29-point hand and crib ownership", () => {
  expect(cribbageQuestionCount(cribbageReviewStep("hand", 0).question)?.flush).toBe(4);
  expect(cribbageQuestionCount(cribbageReviewStep("crib", 0).question)?.flush).toBe(0);
  expect(cribbageQuestionCount(cribbageReviewStep("crib", 1).question)?.flush).toBe(5);
  expect(cribbageQuestionAnswer(cribbageReviewStep("hand", 2).question)).toBe("29");
  for (let position = 0; position < 3; position++) {
    const q = cribbageReviewStep("discard", position).question;
    if (q.kind !== "discard") throw Error("Expected a discard question.");
    expect(q.ownCrib).toBe(position === 1);
    const before = structuredClone(q);
    expect(cribbageQuestionAnswer(q)).toBe(suggestCribbageDiscard(q.hand, q.ownCrib).sort().join(","));
    expect(q).toEqual(before);
    expect(cribbageExerciseGroups(q)[0].cards).toHaveLength(6);
    expect(cribbageExplanation(q)).toContain("not a uniquely legal or guaranteed best discard");
  }
  const groups = cribbageExerciseGroups(cribbageReviewStep("hand", 2).question);
  expect(groups.map(group => group.label)).toEqual(["Kept hand", "Starter"]);
  expect(groups.map(group => group.cards.length)).toEqual([4, 1]);
});

test("Cribbage review mixes completed weak skills and rotates only remaining mistakes", () => {
  const skills = cribbageTopics.map(topic => ({ ...topic, positions: cribbageReviewAdapter.positions[topic.action] }));
  const evidence = { "cribbage-pegging": weak, "cribbage-go": weak, "cribbage-hand": weak, "hearts-object": weak };
  const completed = Object.fromEntries(Object.keys(evidence).map(id => [id, true]));
  const plan = planLearningReview(skills, evidence, completed);
  expect(plan.map(step => step.action)).toEqual(["pegging", "go", "hand", "pegging", "go"]);
  const reviewed = recordLearningReview(evidence, plan.map(step => ({ ...step, clean: step.action !== "go" })));
  expect(reviewed["cribbage-go"]).toEqual({ ...weak, review: { attempts: 1, correct: 0, total: 2, nextPosition: 2 } });
  expect(reviewed["hearts-object"]).toBe(evidence["hearts-object"]);
  const retry = planLearningReview(skills, reviewed, completed);
  expect(retry.map(step => step.action)).toEqual(["go", "go", "go"]);
  expect(retry.map(step => step.position)).toEqual([2, 0, 1]);
  expect(recordLearningReview(reviewed, plan.map(step => ({ ...step, clean: true })))).toEqual(reviewed);
  expect(planLearningReview(skills, evidence, {})).toEqual([]);
});

test("Cribbage review rejects foreign skills, mismatched actions and invalid positions", () => {
  const decision = { skillId: "cribbage-values", title: "Values and the starter", action: "values", position: 0, lessonAttempt: 1, reviewAttempt: 0 };
  for (const action of ["unknown", "constructor", "__proto__", "discard"]) expect(() => cribbageReviewAdapter.load({ ...decision, action }, 0)).toThrow();
  for (const skillId of ["belote-values", "constructor", "__proto__"]) expect(() => cribbageReviewAdapter.load({ ...decision, skillId }, 0)).toThrow();
  for (const position of [-1, 3, 1.5, NaN]) expect(() => cribbageReviewAdapter.load({ ...decision, position }, 0)).toThrow();
  expect(() => cribbageReviewStep("constructor", 0)).toThrow();
});
