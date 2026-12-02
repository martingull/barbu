import { expect, test } from "@playwright/test";
import { bridgeDefinitionFor } from "../../src/games/bridge";
import { bridgeChoiceReviewStep, bridgeReviewAdapterFor } from "../../src/lessons/bridge/review";
import { bridgeChoiceSteps, bridgeLearningSteps, type BridgeChoiceTopic } from "../../src/lessons/bridge/learning";
import { drillDecision } from "../../src/lessons/drillDecision";
import { drillDecisionReview } from "../../src/lessons/decisionReview";
import { compassSeatLabels } from "../../src/presentation/cardDisplay";
import { createLearningSession, checkLearningAnswer, advanceLearningSession } from "../../src/domain/learningSession";
import { planLearningReview, recordLearningReview } from "../../src/domain/learningReview";
import type { BridgeBiddingSystemId } from "../../src/domain/bridgeSystems";

const systems: BridgeBiddingSystemId[] = ["barbu-natural", "acol-foundation", "standard-american"];
const weak = { attempts: 2, correct: 1, total: 3 };
for (const system of systems) {
  test(`Bridge ${system} review reuses all independent companions without changing lesson content`, () => {
    const definition = bridgeDefinitionFor(system), adapter = bridgeReviewAdapterFor(system);
    const reviewTopics = definition.learnSteps.filter(step => step.kind !== "mini-hand");
    expect(Object.keys(adapter.positions).sort()).toEqual(reviewTopics.map(step => step.action).sort());
    for (const topic of reviewTopics) {
      const cardTopic = (["dummy", "declarer", "defense"] as const).find(action => action === topic.action);
      const originals = cardTopic ? bridgeLearningSteps(cardTopic) : bridgeChoiceSteps(topic.action as BridgeChoiceTopic, system);
      expect(adapter.positions[topic.action]).toBe(originals.length);
      const before = structuredClone(originals);
      for (let position = 0; position < adapter.positions[topic.action]; position++) {
        const decision = { skillId: topic.id, title: topic.title, action: topic.action, position, lessonAttempt: 2, reviewAttempt: 0 };
        const exercise = adapter.load(decision, 7);
        const step = "trick" in exercise ? exercise : bridgeChoiceReviewStep(topic.action, exercise.position, system);
        expect(step).toEqual({ ...originals[position].followUp, teaching: { stage: "independent" }, followUp: undefined });
        if ("trick" in step) {
          const correct = step.trick.hand.find(card => drillDecision(step, card).result.clean)!;
          expect(correct).toBeDefined();
          expect(step.trick.legalCardIds).toContain(correct.id);
          expect(step.breakdownByCard?.[correct.id].rows).toContainEqual({ label: "Active hand", value: compassSeatLabels[step.playingSeat ?? "You"] });
          if (topic.action === "dummy" && position < 2) {
            expect(step.playingSeat).toBe("Tutor");
            expect(step.handLabel).toBe("North: choose a card");
            expect(step.referenceHand?.label).toBe("South declarer");
            expect(drillDecisionReview(step, correct, compassSeatLabels).groups[0].captions).toHaveProperty(step.trick.tableBeforeChoice[0].card.id, "West (led)");
          }
          if (topic.action === "defense" && position === 0 || topic.action === "declarer" && position === 1) expect(step.choiceMode).toBe("select");
        } else expect(step.options.some(option => option.id === step.correct)).toBe(true);
        const session = checkLearningAnswer(createLearningSession<typeof step, { clean: boolean }, object>([step]), { clean: false }, {});
        expect(advanceLearningSession(session).phase).toBe("complete");
      }
      expect(originals).toEqual(before);
    }
  });
}

test("Bridge review scopes bidding evidence by agreements while sharing card-play evidence", () => {
  const evidence = { "bridge-bidding": weak, "bridge-acol-bidding": weak, "bridge-american-bidding": weak, "bridge-dummy": weak, "whist-object": weak };
  const completed = Object.fromEntries(Object.keys(evidence).map(id => [id, true]));
  for (const system of systems) {
    const definition = bridgeDefinitionFor(system), adapter = bridgeReviewAdapterFor(system);
    const skills = definition.learnSteps.map(step => ({ ...step, positions: adapter.positions[step.action] }));
    const plan = planLearningReview(skills, evidence, completed);
    expect(plan).toHaveLength(5);
    expect(new Set(plan.map(step => step.skillId))).toEqual(new Set(["bridge-dummy", definition.learnSteps.find(step => step.action === "bidding")!.id]));
    const reviewed = recordLearningReview(evidence, plan.map(step => ({ ...step, clean: step.action === "bidding" })));
    expect(reviewed["bridge-dummy"]).toEqual({ ...weak, review: { attempts: 1, correct: 0, total: 3, nextPosition: 3 } });
    for (const id of Object.keys(evidence).filter(id => !plan.some(step => step.skillId === id))) expect(reviewed[id]).toBe(evidence[id as keyof typeof evidence]);
    const retry = planLearningReview(skills, reviewed, completed);
    expect(retry.map(step => step.action)).toEqual(["dummy", "dummy", "dummy"]);
    expect(recordLearningReview(reviewed, plan.map(step => ({ ...step, clean: true })))).toEqual(reviewed);
    expect(planLearningReview(skills, evidence, {})).toEqual([]);
  }
});

test("Bridge review rejects foreign system skills, unavailable conventions and invalid positions", () => {
  for (const system of systems) {
    const adapter = bridgeReviewAdapterFor(system), topic = bridgeDefinitionFor(system).learnSteps.find(step => step.action === "bidding")!;
    const decision = { skillId: topic.id, title: topic.title, action: topic.action, position: 0, lessonAttempt: 1, reviewAttempt: 0 };
    for (const action of ["unknown", "constructor", "__proto__", ...(system !== "standard-american" ? ["transfers"] : [])])
      expect(() => adapter.load({ ...decision, action }, 0)).toThrow();
    for (const position of [-1, adapter.positions[topic.action], 1.5, NaN]) expect(() => adapter.load({ ...decision, position }, 0)).toThrow();
    expect(() => adapter.load({ ...decision, skillId: "whist-object" }, 0)).toThrow();
    expect(() => bridgeChoiceReviewStep("dummy", 0, system)).toThrow();
  }
  expect(() => bridgeChoiceReviewStep("stayman", 0, "barbu-natural")).toThrow();
});
