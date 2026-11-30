import { spadesDef } from "../../games/spades";
import { independentReviewStep, type LearningReviewAdapter } from "../learningReview";
import { spadesChoiceSteps, type SpadesChoiceTopic } from "./choices";
import { spadesLearningSteps, type SpadesLearningTopic } from "./learning";

const choiceTopics: readonly string[] = ["object", "bid", "score", "settle"];
const cardTopics: readonly string[] = ["follow", "trump", "lead", "nil", "bags"];
const positions = Object.fromEntries(spadesDef.learnSteps.filter(step => step.kind !== "mini-hand").map(step => [step.action, 3]));
function validate(action: string, position: number) {
  if (!Object.prototype.hasOwnProperty.call(positions, action) || !Number.isInteger(position) || position < 0 || position >= positions[action])
    throw Error("This Spades review position could not be loaded.");
}
export function spadesChoiceReviewStep(action: string, position: number) {
  validate(action, position);
  if (!choiceTopics.includes(action)) throw Error("This Spades review needs a card decision.");
  const step = spadesChoiceSteps(action as SpadesChoiceTopic)[position].followUp;
  if (!step) throw Error("This Spades review has no follow-up position.");
  return independentReviewStep(step);
}
export const spadesReviewAdapter: LearningReviewAdapter = {
  positions,
  load(decision, seed) {
    validate(decision.action, decision.position);
    if (choiceTopics.includes(decision.action)) {
      spadesChoiceReviewStep(decision.action, decision.position);
      return { seed, position: decision.position };
    }
    if (!cardTopics.includes(decision.action)) throw Error("This Spades review topic could not be loaded.");
    const step = spadesLearningSteps(decision.action as SpadesLearningTopic)[decision.position].followUp;
    if (!step) throw Error("This Spades review has no follow-up position.");
    return independentReviewStep(step);
  }
};
