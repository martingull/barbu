import { whistDef, type WhistLearnPathAction } from "../../games/whist";
import { independentReviewStep, type LearningReviewAdapter } from "../learningReview";
import { whistLearningSteps } from "./learning";

const positions = Object.fromEntries(whistDef.learnSteps.filter(step => step.kind !== "mini-hand")
  .map(step => [step.action, whistLearningSteps(step.action as WhistLearnPathAction).length]));
export const whistReviewAdapter: LearningReviewAdapter = {
  positions,
  load(decision) {
    if (!Object.prototype.hasOwnProperty.call(positions, decision.action) || !Number.isInteger(decision.position)
      || decision.position < 0 || decision.position >= positions[decision.action])
      throw Error("This Whist review position could not be loaded.");
    const step = whistLearningSteps(decision.action as WhistLearnPathAction)[decision.position].followUp;
    if (!step) throw Error("This Whist review has no follow-up position.");
    return independentReviewStep(step);
  }
};
