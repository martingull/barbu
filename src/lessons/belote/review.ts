import { beloteTopics } from "../../games/belote";
import { independentReviewStep, type LearningReviewAdapter } from "../learningReview";
import { beloteLearningSteps, type BeloteStep } from "./exercises";

export function beloteReviewStep(action: string, position: number): BeloteStep {
  if (!beloteTopics.some(topic => topic.action === action) || !Number.isInteger(position) || position < 0 || position >= 3)
    throw Error("This Belote review position could not be loaded.");
  const step = beloteLearningSteps(action)[position].followUp;
  if (!step) throw Error("This Belote review has no follow-up position.");
  return independentReviewStep(step);
}

export const beloteReviewAdapter: LearningReviewAdapter = {
  positions: Object.fromEntries(beloteTopics.map(topic => [topic.action, 3])),
  load(decision, seed) {
    if (!beloteTopics.some(topic => topic.id === decision.skillId && topic.action === decision.action))
      throw Error("This Belote review topic could not be loaded.");
    beloteReviewStep(decision.action, decision.position);
    return { seed, position: decision.position };
  }
};
