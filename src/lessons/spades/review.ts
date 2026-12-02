import { spadesDef } from "../../games/spades";
import { independentReviewStep, type LearningReviewAdapter } from "../learningReview";
import { isSpadesChoiceTopic, spadesChoiceSteps } from "./choices";
import { spadesLearningSteps, type SpadesLearningTopic } from "./learning";

const positions = Object.fromEntries(spadesDef.learnSteps.filter(step => step.kind !== "mini-hand").map(step => [step.action,
  isSpadesChoiceTopic(step.action) ? spadesChoiceSteps(step.action).length : spadesLearningSteps(step.action as SpadesLearningTopic).length]));
function validate(action: string, position: number) {
  if (!Object.prototype.hasOwnProperty.call(positions, action) || !Number.isInteger(position) || position < 0 || position >= positions[action])
    throw Error("This Spades review position could not be loaded.");
}
export function spadesChoiceReviewStep(action: string, position: number) {
  validate(action, position);
  if (!isSpadesChoiceTopic(action)) throw Error("This Spades review needs a card decision.");
  const step = spadesChoiceSteps(action)[position].followUp;
  if (!step) throw Error("This Spades review has no follow-up position.");
  return independentReviewStep(step);
}
export const spadesReviewAdapter: LearningReviewAdapter = {
  positions,
  load(decision, seed) {
    validate(decision.action, decision.position);
    if (isSpadesChoiceTopic(decision.action)) {
      spadesChoiceReviewStep(decision.action, decision.position);
      return { seed, position: decision.position };
    }
    const step = spadesLearningSteps(decision.action as SpadesLearningTopic)[decision.position].followUp;
    if (!step) throw Error("This Spades review has no follow-up position.");
    return independentReviewStep(step);
  }
};
