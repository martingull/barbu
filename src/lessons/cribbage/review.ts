import { cribbageTopics } from "../../games/cribbage";
import { independentReviewStep, type LearningReviewAdapter } from "../learningReview";
import { cribbageLearningSteps, type CribbageExerciseStep } from "./exercises";

export function cribbageReviewStep(action: string, position: number): CribbageExerciseStep {
  if (!cribbageTopics.some(topic => topic.action === action) || !Number.isInteger(position) || position < 0 || position >= 3)
    throw Error("This Cribbage review position could not be loaded.");
  const step = cribbageLearningSteps(action)[position].followUp;
  if (!step) throw Error("This Cribbage review has no follow-up position.");
  return independentReviewStep(step);
}

export const cribbageReviewAdapter: LearningReviewAdapter = {
  positions: Object.fromEntries(cribbageTopics.map(topic => [topic.action, 3])),
  load(decision, seed) {
    if (!cribbageTopics.some(topic => topic.id === decision.skillId && topic.action === decision.action))
      throw Error("This Cribbage review topic could not be loaded.");
    cribbageReviewStep(decision.action, decision.position);
    return { seed, position: decision.position };
  }
};
