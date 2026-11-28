import { expect, test } from "@playwright/test";
import { beloteTopics } from "../../src/games/belote";
import { beloteReviewAdapter, beloteReviewStep } from "../../src/lessons/belote/review";
import { beloteLearningSteps, beloteAnswerChoices, beloteExerciseReviewGroups } from "../../src/lessons/belote/exercises";
import { evaluateBeloteAnswer, beloteRecommendedAnswer } from "../../src/domain/beloteLearning";
import { createLearningSession, checkLearningAnswer, advanceLearningSession } from "../../src/domain/learningSession";
import { planLearningReview, recordLearningReview } from "../../src/domain/learningReview";
import { compareBeloteCards } from "../../src/presentation/beloteDisplay";

const weak = { attempts: 2, correct: 1, total: 3 };
test("Belote review reuses all 24 companions and their grades without worked answers or follow-ups", () => {
  expect(Object.keys(beloteReviewAdapter.positions)).toEqual(beloteTopics.map(topic => topic.action));
  for (const topic of beloteTopics) {
    const originals = beloteLearningSteps(topic.action), before = structuredClone(originals);
    for (let position = 0; position < 3; position++) {
      const decision = { skillId: topic.id, title: topic.title, action: topic.action, position, lessonAttempt: 2, reviewAttempt: 0 };
      expect(beloteReviewAdapter.load(decision, 19)).toEqual({ seed: 19, position });
      const step = beloteReviewStep(topic.action, position), companion = originals[position].followUp!;
      expect(step).toEqual({ ...companion, teaching: { stage: "independent" }, followUp: undefined });
      expect(step.question).not.toEqual(originals[position].question);
      expect(beloteAnswerChoices(step.question).some(choice => evaluateBeloteAnswer(step.question, choice.id).good)).toBe(true);
      for (const choice of beloteAnswerChoices(step.question))
        expect(evaluateBeloteAnswer(step.question, choice.id)).toEqual(evaluateBeloteAnswer(companion.question, choice.id));
      const session = checkLearningAnswer(createLearningSession<typeof step, { clean: boolean }, object>([step]), { clean: false }, {});
      expect(advanceLearningSession(session).phase).toBe("complete");
      const groups = beloteExerciseReviewGroups(step.question), hand = groups.find(group => group.label === "Cards shown");
      if (hand) {
        expect(hand.preserveOrder).toBe(true);
        expect(hand.cards).toEqual([...step.question.hand].sort(compareBeloteCards(step.question.trump)));
      }
      if (step.question.kind === "trick" || step.question.kind === "play") {
        const table = groups.find(group => group.label === "Table before your choice")!;
        expect(table.cards).toEqual(step.question.trick.map(play => play.card));
        expect(Object.values(table.captions!)[0]).toContain("(led)");
        expect(table.cards).toHaveLength(step.question.trick.length);
      }
    }
    expect(originals).toEqual(before);
  }
});

test("Belote review retains follow, overtrump, forced undertrump and partner-feeding decisions", () => {
  const grade = (action: string, position: number, answer: string) => evaluateBeloteAnswer(beloteReviewStep(action, position).question, answer);
  expect(grade("follow", 0, "7D")).toMatchObject({ good: true, illegal: false, reason: "followed_suit" });
  expect(grade("follow", 0, "AS")).toMatchObject({ good: false, illegal: true });
  expect(grade("trumping", 1, "JS")).toMatchObject({ good: true, illegal: false, reason: "trumped" });
  expect(grade("trumping", 1, "7S")).toMatchObject({ good: false, illegal: true });
  for (const answer of ["7S", "8S"]) expect(grade("trumping", 2, answer)).toMatchObject({ good: true, illegal: false });
  expect(grade("trumping", 2, "AD")).toMatchObject({ good: false, illegal: true });
  expect(grade("partner", 0, "AD")).toMatchObject({ good: true, illegal: false });
  expect(grade("partner", 0, "7H")).toMatchObject({ good: false, illegal: false });
});

test("Belote review keeps anticlockwise compass captions, card values, protected bonuses and settlement", () => {
  const trick = beloteReviewStep("first-trick", 0).question;
  const table = beloteExerciseReviewGroups(trick)[0];
  expect(Object.values(table.captions!)).toEqual(["North (led)", "West", "South", "East"]);
  expect(table.cards).toHaveLength(4);
  expect(beloteRecommendedAnswer(beloteReviewStep("values", 0).question)).toBe("14");
  expect(beloteRecommendedAnswer(beloteReviewStep("bonus", 0).question)).toBe("20");
  expect(beloteRecommendedAnswer(beloteReviewStep("bonus", 1).question)).toBe("0");
  expect(beloteRecommendedAnswer(beloteReviewStep("scoring", 1).question)).toBe("162");
  expect(beloteRecommendedAnswer(beloteReviewStep("scoring", 2).question)).toBe("0");
});

test("Belote review mixes weak completed skills, rotates positions and leaves other evidence alone", () => {
  const skills = beloteTopics.map(topic => ({ ...topic, positions: beloteReviewAdapter.positions[topic.action] }));
  const evidence = { "belote-first-trick": weak, "belote-values": weak, "belote-taking": weak, "hearts-object": weak };
  const completed = Object.fromEntries(Object.keys(evidence).map(id => [id, true]));
  const plan = planLearningReview(skills, evidence, completed);
  expect(plan.map(step => step.action)).toEqual(["first-trick", "values", "taking", "first-trick", "values"]);
  const reviewed = recordLearningReview(evidence, plan.map(step => ({ ...step, clean: step.action !== "values" })));
  expect(reviewed["belote-values"]).toEqual({ ...weak, review: { attempts: 1, correct: 0, total: 2, nextPosition: 2 } });
  expect(reviewed["hearts-object"]).toBe(evidence["hearts-object"]);
  const retry = planLearningReview(skills, reviewed, completed);
  expect(retry.map(step => step.action)).toEqual(["values", "values", "values"]);
  expect(retry.map(step => step.position)).toEqual([2, 0, 1]);
  expect(recordLearningReview(reviewed, plan.map(step => ({ ...step, clean: true })))).toEqual(reviewed);
  expect(planLearningReview(skills, evidence, {})).toEqual([]);
});

test("Belote review rejects foreign skills, mismatched actions and invalid positions", () => {
  const decision = { skillId: "belote-values", title: "Read ranks and points", action: "values", position: 0, lessonAttempt: 1, reviewAttempt: 0 };
  for (const action of ["unknown", "constructor", "__proto__", "taking"]) expect(() => beloteReviewAdapter.load({ ...decision, action }, 0)).toThrow();
  for (const skillId of ["euchre-bowers", "constructor", "__proto__"]) expect(() => beloteReviewAdapter.load({ ...decision, skillId }, 0)).toThrow();
  for (const position of [-1, 3, 1.5, NaN]) expect(() => beloteReviewAdapter.load({ ...decision, position }, 0)).toThrow();
  expect(() => beloteReviewStep("constructor", 0)).toThrow();
});
