import type { BridgeBiddingSystemId } from "../../domain/bridgeSystems";
import { bridgeDefinitionFor } from "../../games/bridge";
import { independentReviewStep, type LearningReviewAdapter } from "../learningReview";
import { bridgeChoiceSteps, bridgeLearningSteps, isBridgeCardTopic, type BridgeChoiceTopic } from "./learning";

function positionCount(action: string, system: BridgeBiddingSystemId) {
  return isBridgeCardTopic(action) ? bridgeLearningSteps(action).length : bridgeChoiceSteps(action as BridgeChoiceTopic, system).length;
}
function validate(action: string, position: number, system: BridgeBiddingSystemId) {
  const topic = bridgeDefinitionFor(system).learnSteps.find(step => step.action === action);
  if (!topic || topic.kind === "mini-hand" || !Number.isInteger(position) || position < 0 || position >= positionCount(action, system))
    throw Error("This Bridge review position could not be loaded.");
  return topic;
}
export function bridgeChoiceReviewStep(action: string, position: number, system: BridgeBiddingSystemId) {
  validate(action, position, system);
  if (isBridgeCardTopic(action)) throw Error("This Bridge review needs a card decision.");
  const step = bridgeChoiceSteps(action as BridgeChoiceTopic, system)[position].followUp;
  if (!step) throw Error("This Bridge review has no follow-up position.");
  return independentReviewStep(step);
}
export function bridgeReviewAdapterFor(system: BridgeBiddingSystemId): LearningReviewAdapter {
  return {
    positions: Object.fromEntries(bridgeDefinitionFor(system).learnSteps.filter(step => step.kind !== "mini-hand").map(step => [step.action, positionCount(step.action, system)])),
    load(decision, seed) {
      const topic = validate(decision.action, decision.position, system);
      if (topic.id !== decision.skillId) throw Error("This Bridge review uses different bidding agreements.");
      if (!isBridgeCardTopic(decision.action)) {
        bridgeChoiceReviewStep(decision.action, decision.position, system);
        return { seed, position: decision.position };
      }
      const step = bridgeLearningSteps(decision.action)[decision.position].followUp;
      if (!step) throw Error("This Bridge review has no follow-up position.");
      return independentReviewStep(step);
    }
  };
}
