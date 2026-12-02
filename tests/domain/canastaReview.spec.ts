import { expect, test } from "@playwright/test";
import { canastaTopics } from "../../src/games/canasta";
import { canastaReviewAdapter, canastaReviewStep } from "../../src/lessons/canasta/review";
import { canastaLearningSteps, canastaExerciseChoices, answerCanastaExercise, canastaFeedbackBreakdown } from "../../src/lessons/canasta/exercises";
import { createLearningSession, checkLearningAnswer, advanceLearningSession } from "../../src/domain/learningSession";
import { planLearningReview, recordLearningReview } from "../../src/domain/learningReview";

const weak = { attempts: 2, correct: 1, total: 3 };
test("Canasta review reuses all 30 independent companions and their existing engine-backed graders", () => {
  expect(Object.keys(canastaReviewAdapter.positions)).toEqual(canastaTopics.map(topic => topic.action));
  for (const topic of canastaTopics) {
    const originals = canastaLearningSteps(topic.action), before = structuredClone(originals);
    for (let position = 0; position < 3; position++) {
      const decision = { skillId: topic.id, title: topic.title, action: topic.action, position, lessonAttempt: 2, reviewAttempt: 0 };
      expect(canastaReviewAdapter.load(decision, 19)).toEqual({ seed: 19, position });
      const step = canastaReviewStep(topic.action, position), companion = originals[position].followUp!;
      expect(step).toEqual({ ...companion, teaching: { stage: "independent" }, followUp: undefined });
      const state = structuredClone(step.session), choices = canastaExerciseChoices(topic.action, step);
      const answers = choices.map(choice => answerCanastaExercise(topic.action, step, choice.id));
      expect(answers.some(answer => answer.good && !answer.illegal)).toBe(true);
      expect(answers.some(answer => !answer.good)).toBe(true);
      for (const choice of choices) expect(answerCanastaExercise(topic.action, step, choice.id))
        .toEqual(answerCanastaExercise(topic.action, companion, choice.id));
      expect(canastaFeedbackBreakdown(topic.action, step)).toEqual(canastaFeedbackBreakdown(topic.action, companion));
      expect(step.session).toEqual(state);
      const session = checkLearningAnswer(createLearningSession<typeof step, { clean: boolean }, object>([step]), { clean: false }, {});
      expect(advanceLearningSession(session).phase).toBe("complete");
    }
    expect(originals).toEqual(before);
  }
});

test("Canasta review mixes only evidenced completed topics and rotates missed positions without changing lesson scores", () => {
  const skills = canastaTopics.map(topic => ({ ...topic, positions: canastaReviewAdapter.positions[topic.action] }));
  const evidence = { "canasta-opening": weak, "canasta-risk": weak, "canasta-discard": weak, "gin-knock": weak };
  const completed = Object.fromEntries(Object.keys(evidence).map(id => [id, true]));
  const plan = planLearningReview(skills, evidence, completed);
  expect(plan.map(step => step.action)).toEqual(["opening", "risk", "discard", "opening", "risk"]);
  const reviewed = recordLearningReview(evidence, plan.map(step => ({ ...step, clean: step.action !== "risk" })));
  expect(reviewed["canasta-risk"]).toEqual({ ...weak, review: { attempts: 1, correct: 0, total: 2, nextPosition: 2 } });
  expect(reviewed["gin-knock"]).toBe(evidence["gin-knock"]);
  const retry = planLearningReview(skills, reviewed, completed);
  expect(retry.map(step => step.action)).toEqual(["risk", "risk", "risk"]);
  expect(retry.map(step => step.position)).toEqual([2, 0, 1]);
  expect(recordLearningReview(reviewed, plan.map(step => ({ ...step, clean: true })))).toEqual(reviewed);
  expect(planLearningReview(skills, evidence, {})).toEqual([]);
});

test("Canasta review rejects foreign skills, mismatched actions and invalid companion positions", () => {
  const decision = { skillId: "canasta-opening", title: "Open together", action: "opening", position: 0, lessonAttempt: 1, reviewAttempt: 0 };
  for (const action of ["unknown", "constructor", "__proto__", "score"])
    expect(() => canastaReviewAdapter.load({ ...decision, action }, 0)).toThrow();
  for (const skillId of ["gin-knock", "constructor", "__proto__"])
    expect(() => canastaReviewAdapter.load({ ...decision, skillId }, 0)).toThrow();
  for (const position of [-1, 3, 1.5, NaN]) expect(() => canastaReviewAdapter.load({ ...decision, position }, 0)).toThrow();
  expect(() => canastaReviewStep("constructor", 0)).toThrow();
});
