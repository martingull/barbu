import type { BridgeBiddingSystemId } from "../../domain/bridgeSystems";
import { bridgeDefinitionFor } from "../../games/bridge";
import { independentReviewStep, type LearningReviewAdapter } from "../learningReview";
import { bridgeChoiceSteps, bridgeLearningSteps, type BridgeChoiceTopic } from "./learning";

const cardTopics = ["dummy", "declarer", "defense"] as const;
function validate(action: string, position: number, system: BridgeBiddingSystemId) {
  const topic = bridgeDefinitionFor(system).learnSteps.find(step => step.action === action);
  if (!topic || topic.kind === "mini-hand" || !Number.isInteger(position) || position < 0 || position >= 3)
    throw Error("This Bridge review position could not be loaded.");
  return topic;
}
export function bridgeChoiceReviewStep(action: string, position: number, system: BridgeBiddingSystemId) {
  validate(action, position, system);
  if (cardTopics.some(topic => topic === action)) throw Error("This Bridge review needs a card decision.");
  const step = bridgeChoiceSteps(action as BridgeChoiceTopic, system)[position].followUp;
  if (!step) throw Error("This Bridge review has no follow-up position.");
  return independentReviewStep(step);
}
export function bridgeReviewAdapterFor(system: BridgeBiddingSystemId): LearningReviewAdapter {
  return {
    positions: Object.fromEntries(bridgeDefinitionFor(system).learnSteps.filter(step => step.kind !== "mini-hand").map(step => [step.action, 3])),
    load(decision, seed) {
      const topic = validate(decision.action, decision.position, system);
      if (topic.id !== decision.skillId) throw Error("This Bridge review uses different bidding agreements.");
      const cardTopic = cardTopics.find(topic => topic === decision.action);
      if (!cardTopic) {
        bridgeChoiceReviewStep(decision.action, decision.position, system);
        return { seed, position: decision.position };
      }
      const step = bridgeLearningSteps(cardTopic)[decision.position].followUp;
      if (!step) throw Error("This Bridge review has no follow-up position.");
      return independentReviewStep(step);
    }
  };
}
