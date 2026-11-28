import { expect, test } from "@playwright/test";
import { euchreTopics } from "../../src/games/euchre";
import { euchreReviewAdapter, euchreReviewStep } from "../../src/lessons/euchre/review";
import { euchreLearningSteps, euchreExerciseChoices, euchreExerciseFeedback, euchreExerciseGroups, euchreExerciseReviewGroups, continueEuchreLinkedSteps } from "../../src/lessons/euchre/exercises";
import { evaluateEuchreAnswer, euchreRecommendedChoice } from "../../src/domain/euchreLearning";
import { createLearningSession, checkLearningAnswer, advanceLearningSession } from "../../src/domain/learningSession";
import { planLearningReview, recordLearningReview } from "../../src/domain/learningReview";
import { compareEuchreCards } from "../../src/presentation/euchreDisplay";
import { sortCardsForDisplay } from "../../src/presentation/cardOrdering";

const weak = { attempts: 2, correct: 1, total: 3 };
test("Euchre review reuses all 27 companions and existing grades without worked hints or linked states", () => {
  expect(Object.keys(euchreReviewAdapter.positions)).toEqual(euchreTopics.map(topic => topic.action));
  for (const topic of euchreTopics) {
    const originals = euchreLearningSteps(topic.action), before = structuredClone(originals);
    for (let position = 0; position < 3; position++) {
      const decision = { skillId: topic.id, title: topic.title, action: topic.action, position, lessonAttempt: 2, reviewAttempt: 0 };
      expect(euchreReviewAdapter.load(decision, 19)).toEqual({ seed: 19, position });
      const step = euchreReviewStep(topic.action, position), companion = originals[position].followUp!;
      expect(step).toEqual({ ...companion, teaching: { stage: "independent" }, followUp: undefined, linked: undefined });
      expect(step.id).not.toBe(originals[position].id);
      expect(euchreExerciseChoices(step).some(choice => evaluateEuchreAnswer(step, choice.id).good)).toBe(true);
      for (const choice of euchreExerciseChoices(step)) expect(evaluateEuchreAnswer(step, choice.id)).toEqual(evaluateEuchreAnswer(companion, choice.id));
      const groups = euchreExerciseGroups(step), recap = euchreExerciseReviewGroups(step);
      for (const [index, group] of recap.entries()) {
        expect(group.preserveOrder).toBe(true);
        expect(group.cards).toEqual(groups[index].captions ? groups[index].cards : sortCardsForDisplay(groups[index].cards, compareEuchreCards(step.trump)));
        expect(group.captions).toEqual(groups[index].captions);
      }
      const session = checkLearningAnswer(createLearningSession<typeof step, { clean: boolean }, object>([step]), { clean: false }, {});
      expect(advanceLearningSession(session).phase).toBe("complete");
    }
    expect(originals).toEqual(before);
  }
});

test("Euchre hand review discards cannot rewrite later positions or claim a learner's earlier choice", () => {
  const steps = [0, 1, 2].map(position => euchreReviewStep("hand", position));
  const before = structuredClone(steps), discard = steps[1];
  expect(steps.map(step => step.kind)).toEqual(["pickup", "discard", "follow"]);
  const other = discard.hand.find(card => card.id !== euchreRecommendedChoice(discard))!;
  expect(evaluateEuchreAnswer(discard, other.id)).toMatchObject({ good: false, illegal: false });
  expect(continueEuchreLinkedSteps(steps, 1, other.id)).toBe(steps);
  expect(steps).toEqual(before);
  expect(euchreExerciseFeedback(steps[2], euchreRecommendedChoice(steps[2]))).not.toContain("after your own dealer discard");
});

test("Euchre review mixes its completed weak skills and rotates only outstanding topics", () => {
  const skills = euchreTopics.map(topic => ({ ...topic, positions: euchreReviewAdapter.positions[topic.action] }));
  const evidence = { "euchre-first-trick": weak, "euchre-bowers": weak, "euchre-second": weak, "canasta-risk": weak };
  const completed = Object.fromEntries(Object.keys(evidence).map(id => [id, true]));
  const plan = planLearningReview(skills, evidence, completed);
  expect(plan.map(step => step.action)).toEqual(["first-trick", "bowers", "second", "first-trick", "bowers"]);
  const reviewed = recordLearningReview(evidence, plan.map(step => ({ ...step, clean: step.action !== "bowers" })));
  expect(reviewed["euchre-bowers"]).toEqual({ ...weak, review: { attempts: 1, correct: 0, total: 2, nextPosition: 2 } });
  expect(reviewed["canasta-risk"]).toBe(evidence["canasta-risk"]);
  const retry = planLearningReview(skills, reviewed, completed);
  expect(retry.map(step => step.action)).toEqual(["bowers", "bowers", "bowers"]);
  expect(retry.map(step => step.position)).toEqual([2, 0, 1]);
  expect(recordLearningReview(reviewed, plan.map(step => ({ ...step, clean: true })))).toEqual(reviewed);
  expect(planLearningReview(skills, evidence, {})).toEqual([]);
});

test("Euchre review rejects foreign skills, mismatched actions and invalid positions", () => {
  const decision = { skillId: "euchre-bowers", title: "Meet the bowers", action: "bowers", position: 0, lessonAttempt: 1, reviewAttempt: 0 };
  for (const action of ["unknown", "constructor", "__proto__", "score"]) expect(() => euchreReviewAdapter.load({ ...decision, action }, 0)).toThrow();
  for (const skillId of ["canasta-risk", "constructor", "__proto__"]) expect(() => euchreReviewAdapter.load({ ...decision, skillId }, 0)).toThrow();
  for (const position of [-1, 3, 1.5, NaN]) expect(() => euchreReviewAdapter.load({ ...decision, position }, 0)).toThrow();
  expect(() => euchreReviewStep("constructor", 0)).toThrow();
});
