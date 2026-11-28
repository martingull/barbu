import { canastaTopics } from "../../games/canasta";
import { independentReviewStep, type LearningReviewAdapter } from "../learningReview";
import { canastaLearningSteps } from "./exercises";

export function canastaReviewStep(action: string, position: number) {
  if (!canastaTopics.some(topic => topic.action === action) || !Number.isInteger(position) || position < 0 || position >= 3)
    throw Error("This Canasta review position could not be loaded.");
  const step = canastaLearningSteps(action)[position].followUp;
  if (!step) throw Error("This Canasta review has no follow-up position.");
  return independentReviewStep(step);
}
export const canastaReviewAdapter: LearningReviewAdapter = {
  positions: Object.fromEntries(canastaTopics.map(topic => [topic.action, 3])),
  load(decision, seed) {
    if (!canastaTopics.some(topic => topic.id === decision.skillId && topic.action === decision.action))
      throw Error("This Canasta review topic could not be loaded.");
    canastaReviewStep(decision.action, decision.position);
    return { seed, position: decision.position };
  }
};
