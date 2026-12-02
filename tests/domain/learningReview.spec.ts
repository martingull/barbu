import { expect, test } from "@playwright/test";
import { planLearningReview, recordLearningReview, type ReviewSkill } from "../../src/domain/learningReview";
import { needsLearningReview, recordLearningAttempt, type LearningEvidence } from "../../src/domain/learningEvidence";
import { normalizeLearningEvidence } from "../../src/persistence/learningEvidence";
import { heartsDef } from "../../src/games/hearts";
import { ginDefinitionFor } from "../../src/games/ginRummy";
import { heartsReviewAdapter, heartsPassReviewStep } from "../../src/lessons/hearts/review";
import { heartsPassingSteps, heartsPracticeSteps } from "../../src/lessons/hearts/exercises";
import { ginReviewAdapter, ginReviewStep } from "../../src/lessons/gin-rummy/review";
import { ginLearningSteps, ginExerciseChoices, ginExerciseAnswer, advanceGinLearningSession } from "../../src/lessons/gin-rummy/exercises";
import { defaultGinSettings, type GinSettings } from "../../src/domain/ginRummyRules";
import { createLearningSession, checkLearningAnswer } from "../../src/domain/learningSession";
import { evaluateHeartsPass } from "../../src/domain/heartsPractice";
import { drillDecision } from "../../src/lessons/drillDecision";
import { spadesDef } from "../../src/games/spades";
import { spadesReviewAdapter, spadesChoiceReviewStep } from "../../src/lessons/spades/review";
import { spadesChoiceSteps, spadesChoiceDecision, type SpadesChoiceTopic } from "../../src/lessons/spades/choices";
import { spadesLearningSteps, type SpadesLearningTopic } from "../../src/lessons/spades/learning";
import { advanceLearningSession } from "../../src/domain/learningSession";
import { whistDef, type WhistLearnPathAction } from "../../src/games/whist";
import { whistReviewAdapter } from "../../src/lessons/whist/review";
import { whistLearningSteps } from "../../src/lessons/whist/learning";

const skills: ReviewSkill[] = [
  { id: "first", action: "a", title: "First skill", positions: 3 },
  { id: "second", action: "b", title: "Second skill", positions: 3 },
  { id: "other", action: "c", title: "Other skill", positions: 3 }
];
const weak = { attempts: 2, correct: 1, total: 3 };

test("review selects only evidenced, completed weak skills and mixes at most five positions", () => {
  expect(planLearningReview(skills, {}, { first: true })).toEqual([]);
  expect(planLearningReview(skills, { first: weak }, {})).toEqual([]);
  expect(planLearningReview(skills, { first: { ...weak, correct: 3 } }, { first: true })).toEqual([]);
  const evidence = { first: weak, second: { ...weak, correct: 0 }, other: weak };
  const plan = planLearningReview(skills, evidence, { first: true, second: true });
  expect(plan).toHaveLength(5);
  expect(plan.map(decision => decision.skillId)).toEqual(["second", "first", "second", "first", "second"]);
  expect(new Set(plan.map(decision => `${decision.skillId}:${decision.position}`)).size).toBe(5);
  expect(planLearningReview(skills, { first: weak }, { first: true })).toHaveLength(3);
  expect(planLearningReview([{ ...skills[0], positions: 1 }], { first: weak }, { first: true })).toEqual([]);
  expect(planLearningReview([skills[0], skills[0]], { first: weak }, { first: true })).toHaveLength(3);
});

test("a completed review preserves lesson scores and other games, and a new lesson reopens review", () => {
  const evidence = Object.freeze({ first: Object.freeze({ ...weak }), other: Object.freeze({ ...weak }) });
  const plan = planLearningReview(skills, evidence, { first: true });
  const results = plan.map(decision => ({ ...decision, clean: true }));
  const reviewed = recordLearningReview(evidence, results);
  expect(reviewed.first).toEqual({ ...weak, review: { attempts: 1, correct: 3, total: 3, nextPosition: 3 } });
  expect(reviewed.other).toBe(evidence.other);
  expect(needsLearningReview(reviewed.first)).toBe(false);
  expect(planLearningReview(skills, reviewed, { first: true })).toEqual([]);
  expect(recordLearningReview(reviewed, results)).toEqual(reviewed);
  expect(recordLearningReview({}, results)).toEqual({});
  expect(recordLearningReview(evidence, results.slice(0, 2))).toBe(evidence);
  const nextLesson = recordLearningAttempt(reviewed, "first", [{ clean: false }]);
  expect(nextLesson.first.attempts).toBe(3);
  expect(nextLesson.first.review).toBeUndefined();
  expect(needsLearningReview(nextLesson.first)).toBe(true);
  expect(recordLearningReview(nextLesson, results)).toEqual(nextLesson);
});

test("missed review goals remain available and positions rotate on the next complete attempt", () => {
  const five = [{ ...skills[0], positions: 5 }, skills[1]];
  const evidence = { first: weak, second: weak };
  const plan = planLearningReview(five, evidence, { first: true, second: true });
  const reviewed = recordLearningReview(evidence, plan.map(decision => ({ ...decision, clean: decision.skillId === "second" })));
  expect(needsLearningReview(reviewed.first)).toBe(true);
  const next = planLearningReview(five, reviewed, { first: true, second: true });
  expect(next).toHaveLength(5);
  expect(next.map(decision => decision.skillId)).toEqual(Array(5).fill("first"));
  expect(next.map(decision => decision.position)).toEqual([3, 4, 0, 1, 2]);
});

test("legacy evidence round trips and invalid optional review data cannot erase a weak lesson", () => {
  const review = { attempts: 1, correct: 2, total: 3, nextPosition: 3 };
  const saved = { version: 1, skills: { first: { ...weak, review }, other: weak } };
  expect(normalizeLearningEvidence(saved)).toEqual(saved);
  for (const bad of [null, {}, { ...review, total: 0 }, { ...review, total: 6 }, { ...review, correct: 4 },
    { ...review, attempts: -1 }, { ...review, nextPosition: 1 }, { ...review, nextPosition: Infinity }]) {
    const restored = normalizeLearningEvidence({ version: 1, skills: { first: { ...weak, review: bad } } });
    expect(restored?.skills.first).toEqual(weak);
    expect(needsLearningReview(restored?.skills.first)).toBe(true);
  }
});

test("Hearts review uses independently answered companions and the existing graders", () => {
  for (const topic of heartsDef.learnSteps) for (let position = 0; position < heartsReviewAdapter.positions[topic.action]; position++) {
    const decision = { skillId: topic.id, title: topic.title, action: topic.action, position, lessonAttempt: 1, reviewAttempt: 0 };
    for (const seed of [0, 7, 19]) {
      const exercise = heartsReviewAdapter.load(decision, seed);
      if ("trick" in exercise) {
        expect(exercise.followUp).toBeUndefined();
        expect(exercise.teaching).toEqual({ stage: "independent" });
        expect(exercise.trick.hand.some(card => drillDecision(exercise, card).result.clean)).toBe(true);
        if (topic.action === "avoid") expect(exercise.scenarioId).not.toBe(heartsPracticeSteps(seed, "avoid-hearts")[position].scenarioId);
      } else {
        const passing = heartsPassReviewStep(exercise.seed, exercise.position);
        expect(passing.followUp).toBeUndefined();
        expect(passing.teaching).toEqual({ stage: "independent" });
        expect(passing.playerHand).not.toEqual(heartsPassingSteps(seed)[position].playerHand);
        expect(evaluateHeartsPass(passing, passing.recommendedPass.map(card => card.id)).outcomeKind).toBe("good");
      }
    }
  }
});

test("Gin review covers every authored topic and both profiles, including independent turn stages", () => {
  for (const settings of [defaultGinSettings, { profile: "american" } as GinSettings]) {
    const definition = ginDefinitionFor(settings);
    for (const topic of definition.learnSteps) for (let position = 0; position < ginReviewAdapter.positions[topic.action]; position++) {
      const step = ginReviewStep(topic.action, position, settings);
      expect(step.settings).toEqual(settings);
      expect(step.hand).not.toEqual(ginLearningSteps(topic.action, settings)[position].hand);
      expect(step.followUp).toBeUndefined();
      expect(step.teaching).toEqual({ stage: "independent" });
      const correct = ginExerciseChoices(topic.action, step).find(choice => ginExerciseAnswer(topic.action, step, choice.id).good);
      expect(correct).toBeDefined();
      expect(ginExerciseAnswer(topic.action, step, correct!.id).illegal).not.toBe(true);
      const session = checkLearningAnswer(createLearningSession<typeof step, { clean: boolean }, object>([step]), { clean: true }, {});
      expect(advanceGinLearningSession(session, correct!.id).phase).toBe("complete");
    }
  }
});

test("Spades review covers every topic with independently graded companion positions", () => {
  const topics = spadesDef.learnSteps.filter(step => step.kind !== "mini-hand");
  expect(Object.keys(spadesReviewAdapter.positions).sort()).toEqual(topics.map(step => step.action).sort());
  for (const topic of topics) for (let position = 0; position < spadesReviewAdapter.positions[topic.action]; position++) {
    const decision = { skillId: topic.id, title: topic.title, action: topic.action, position, lessonAttempt: 1, reviewAttempt: 0 };
    const exercise = spadesReviewAdapter.load(decision, 7);
    if ("trick" in exercise) {
      const base = spadesLearningSteps(topic.action as SpadesLearningTopic)[position];
      expect(exercise.scenarioId).not.toBe(base.scenarioId);
      expect(exercise.followUp).toBeUndefined();
      expect(exercise.teaching).toEqual({ stage: "independent" });
      expect(exercise.trick.hand.some(card => drillDecision(exercise, card).result.clean)).toBe(true);
    } else {
      const step = spadesChoiceReviewStep(topic.action, exercise.position);
      expect(step.id).not.toBe(spadesChoiceSteps(topic.action as SpadesChoiceTopic)[position].id);
      expect(step.followUp).toBeUndefined();
      expect(step.teaching).toEqual({ stage: "independent" });
      expect(spadesChoiceDecision(step, step.correct).result.clean).toBe(true);
      const wrong = step.options.find(option => option.id !== step.correct)!;
      const session = checkLearningAnswer(createLearningSession<typeof step, { clean: boolean }, object>([step]), { clean: false }, {});
      expect(spadesChoiceDecision(step, wrong.id).result.clean).toBe(false);
      expect(advanceLearningSession(session).phase).toBe("complete");
    }
  }
});

test("Spades review only mixes its evidenced weak skills and preserves original lesson attempts", () => {
  const skills = spadesDef.learnSteps.map(step => ({ id: step.id, title: step.title, action: step.action, positions: spadesReviewAdapter.positions[step.action] ?? 0 }));
  const evidence = { "spades-books": { ...weak, correct: 0 }, "spades-nil": weak, "hearts-object": weak };
  const completed = { "spades-books": true, "spades-nil": true, "spades-scoring": true, "hearts-object": true };
  const plan = planLearningReview(skills, evidence, completed);
  expect(plan.map(decision => decision.action)).toEqual(["bid", "nil", "bid", "nil", "bid"]);
  const reviewed = recordLearningReview(evidence, plan.map((decision, index) => ({ ...decision, clean: index !== 0 })));
  expect(reviewed["spades-books"]).toEqual({ ...evidence["spades-books"], review: { attempts: 1, correct: 2, total: 3, nextPosition: 3 } });
  expect(reviewed["spades-nil"].review).toMatchObject({ correct: 2, total: 2 });
  expect(reviewed["hearts-object"]).toBe(evidence["hearts-object"]);
  expect(planLearningReview(skills, reviewed, completed).map(decision => decision.action)).toEqual(["bid", "bid", "bid"]);
  expect(recordLearningReview(reviewed, plan.map(decision => ({ ...decision, clean: true })))).toEqual(reviewed);
});

test("Spades review rejects unavailable topics and invalid positions before rendering", () => {
  const decision = { skillId: "spades-books", title: "Count books", action: "bid", position: 0, lessonAttempt: 1, reviewAttempt: 0 };
  for (const action of ["unknown", "constructor", "__proto__"])
    expect(() => spadesReviewAdapter.load({ ...decision, action }, 0)).toThrow();
  for (const position of [-1, 3, 1.5, NaN])
    expect(() => spadesReviewAdapter.load({ ...decision, position }, 0)).toThrow();
  expect(() => spadesChoiceReviewStep("nil", 0)).toThrow();
});

test("Whist review covers every authored topic with independent companions and the existing graders", () => {
  const topics = whistDef.learnSteps.filter(step => step.kind !== "mini-hand");
  expect(Object.keys(whistReviewAdapter.positions).sort()).toEqual(topics.map(step => step.action).sort());
  for (const entry of topics) {
    const topic = { ...entry, action: entry.action as WhistLearnPathAction };
    const originals = whistLearningSteps(topic.action);
    const before = structuredClone(originals);
    expect(whistReviewAdapter.positions[topic.action]).toBe(originals.length);
    for (let position = 0; position < originals.length; position++) {
      const decision = { skillId: topic.id, title: topic.title, action: topic.action, position, lessonAttempt: 1, reviewAttempt: 0 };
      const exercise = whistReviewAdapter.load(decision, 7);
      expect("trick" in exercise).toBe(true);
      if (!("trick" in exercise)) throw Error("Whist review needs a card decision.");
      expect(exercise.scenarioId).not.toBe(originals[position].scenarioId);
      expect(exercise.trick).toEqual(originals[position].followUp!.trick);
      expect(exercise.breakdownByCard).toEqual(originals[position].followUp!.breakdownByCard);
      expect(exercise.followUp).toBeUndefined();
      expect(exercise.teaching).toEqual({ stage: "independent" });
      const card = exercise.trick.hand.find(card => drillDecision(exercise, card).result.clean)!;
      expect(card).toBeDefined();
      expect(exercise.trick.legalCardIds).toContain(card.id);
      if (topic.action === "object") expect(exercise.choiceMode).toBe("identify");
      if (topic.action === "lead" || topic.action === "return") expect(exercise.choiceMode).toBe("select");
      const session = checkLearningAnswer(createLearningSession<typeof exercise, { clean: boolean }, object>([exercise]), { clean: false }, {});
      expect(advanceLearningSession(session).phase).toBe("complete");
    }
    expect(whistLearningSteps(topic.action)).toEqual(before);
  }
});

test("Whist review mixes only completed weak topics, rotates positions and preserves lesson evidence", () => {
  const skills = whistDef.learnSteps.map(step => ({ id: step.id, title: step.title, action: step.action, positions: whistReviewAdapter.positions[step.action] ?? 0 }));
  const evidence = { "whist-object": { ...weak, correct: 0 }, "whist-opening-lead": weak,
    "whist-odd-tricks": { ...weak, correct: 2 }, "spades-books": weak };
  const completed = Object.fromEntries(Object.keys(evidence).map(id => [id, true]));
  const plan = planLearningReview(skills, evidence, completed);
  expect(plan.map(decision => decision.action)).toEqual(["object", "lead", "odd", "object", "lead"]);
  const reviewed = recordLearningReview(evidence, plan.map((decision, index) => ({ ...decision, clean: index !== 0 })));
  expect(reviewed["whist-object"]).toEqual({ ...evidence["whist-object"], review: { attempts: 1, correct: 1, total: 2, nextPosition: 2 } });
  expect(reviewed["whist-opening-lead"].review).toMatchObject({ correct: 2, total: 2 });
  expect(reviewed["spades-books"]).toBe(evidence["spades-books"]);
  const next = planLearningReview(skills, reviewed, completed);
  expect(next.map(decision => decision.action)).toEqual(["object", "object", "object"]);
  expect(next.map(decision => decision.position)).toEqual([2, 0, 1]);
  expect(recordLearningReview(reviewed, plan.map(decision => ({ ...decision, clean: true })))).toEqual(reviewed);
});

test("Whist review rejects unknown topics and invalid companion positions before rendering", () => {
  const decision = { skillId: "whist-object", title: "Win tricks together", action: "object", position: 0, lessonAttempt: 1, reviewAttempt: 0 };
  for (const action of ["unknown", "constructor", "__proto__", "return-the-suit"])
    expect(() => whistReviewAdapter.load({ ...decision, action }, 0)).toThrow();
  for (const action of Object.keys(whistReviewAdapter.positions))
    for (const position of [-1, whistReviewAdapter.positions[action], 1.5, NaN]) expect(() => whistReviewAdapter.load({ ...decision, action, position }, 0)).toThrow();
});
