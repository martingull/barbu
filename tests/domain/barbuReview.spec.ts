import { expect, test } from "@playwright/test";
import { barbuDef, barbuStrategyTopics } from "../../src/games/barbu";
import { barbuReviewAdapter } from "../../src/lessons/barbu/review";
import { barbuLearningSteps } from "../../src/lessons/barbu/learning";
import { drillDecision } from "../../src/lessons/drillDecision";
import { planLearningReview, recordLearningReview } from "../../src/domain/learningReview";
import { createLearningSession, checkLearningAnswer, advanceLearningSession } from "../../src/domain/learningSession";

const weak = { attempts: 2, correct: 1, total: 3 };
test("Barbu review retains all 21 companions, contract grades and forced-penalty acceptance without hints", () => {
  expect(barbuReviewAdapter.positions).toEqual({ lesson: 3, domino: 3,
    ...Object.fromEntries(barbuStrategyTopics.map(topic => [topic.action, 3])) });
  let forcedPenalties = 0;
  for (const topic of barbuDef.learnSteps.filter(step => step.lessonId)) {
    const originals = barbuLearningSteps(topic.lessonId!), before = structuredClone(originals);
    for (let position = 0; position < 3; position++) {
      const decision = { skillId: topic.id, title: topic.title, action: topic.exerciseAction ?? topic.action, position, lessonAttempt: 2, reviewAttempt: 0 };
      const step = barbuReviewAdapter.load(decision, 7);
      if (!("trick" in step)) throw Error("Barbu review must use a short card decision.");
      const companion = originals[position].followUp!;
      expect(step).toEqual({ ...companion, teaching: { stage: "independent" }, followUp: undefined,
        trick: { ...companion.trick, emptyExplanation: "" } });
      expect(step.contract).toBe(originals[position].contract);
      expect(step.trick.hand.some(card => drillDecision(step, card).result.clean)).toBe(true);
      for (const card of step.trick.hand) {
        const result = drillDecision(step, card).result;
        expect(result).toEqual(drillDecision(companion, card).result);
        if (!step.trick.legalCardIds.includes(card.id)) expect(result).toMatchObject({ outcome: "illegal", clean: false });
        if (result.outcome === "penalty" && result.clean) forcedPenalties++;
      }
      const session = checkLearningAnswer(createLearningSession<typeof step, { clean: boolean }, object>([step]), { clean: false }, {});
      expect(advanceLearningSession(session).phase).toBe("complete");
    }
    expect(originals).toEqual(before);
  }
  expect(forcedPenalties).toBeGreaterThan(0);
});

test("Barbu review distinguishes contracts sharing the lesson action and rotates only missed skills", () => {
  const skills = barbuDef.learnSteps.map(step => ({ ...step, action: step.exerciseAction ?? step.action,
    positions: barbuReviewAdapter.positions[step.exerciseAction ?? step.action] }));
  const evidence = { "meet-contract": weak, "spot-danger": weak, "contract-domino": weak, "bridge-dummy": weak };
  const complete = Object.fromEntries(Object.keys(evidence).map(id => [id, true]));
  const plan = planLearningReview(skills, evidence, complete);
  expect(plan.map(step => step.skillId)).toEqual(["meet-contract", "spot-danger", "contract-domino", "meet-contract", "spot-danger"]);
  expect(plan.map(step => (barbuReviewAdapter.load(step, 1) as { contract: string }).contract))
    .toEqual(["No Hearts", "No Queens", "Domino", "No Hearts", "No Queens"]);
  const reviewed = recordLearningReview(evidence, plan.map(step => ({ ...step, clean: step.skillId !== "meet-contract" })));
  expect(reviewed["meet-contract"]).toEqual({ ...weak, review: { attempts: 1, correct: 0, total: 2, nextPosition: 2 } });
  expect(reviewed["bridge-dummy"]).toBe(evidence["bridge-dummy"]);
  const retry = planLearningReview(skills, reviewed, complete);
  expect(retry.map(step => step.position)).toEqual([2, 0, 1]);
  expect(retry.every(step => step.skillId === "meet-contract")).toBe(true);
  expect(recordLearningReview(reviewed, plan.map(step => ({ ...step, clean: true })))).toEqual(reviewed);
  expect(planLearningReview(skills, evidence, {})).toEqual([]);
});

test("Barbu review rejects wrong skills, mismatched actions and invalid positions", () => {
  const decision = { skillId: "contract-domino", title: "Build Domino", action: "domino", position: 0, lessonAttempt: 1, reviewAttempt: 0 };
  for (const skillId of ["unknown", "constructor", "__proto__", "bridge-dummy", "meet-contract"])
    expect(() => barbuReviewAdapter.load({ ...decision, skillId }, 0)).toThrow();
  for (const action of ["lesson", "mixed", "constructor", "__proto__"])
    expect(() => barbuReviewAdapter.load({ ...decision, action }, 0)).toThrow();
  for (const position of [-1, 3, 1.5, NaN]) expect(() => barbuReviewAdapter.load({ ...decision, position }, 0)).toThrow();
});
