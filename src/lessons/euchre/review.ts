import { euchreTopics } from "../../games/euchre";
import { independentReviewStep, type LearningReviewAdapter } from "../learningReview";
import { euchreLearningSteps, type EuchreExerciseStep } from "./exercises";

export function euchreReviewStep(action: string, position: number): EuchreExerciseStep {
  if (!euchreTopics.some(topic => topic.action === action) || !Number.isInteger(position) || position < 0 || position >= 3)
    throw Error("This Euchre review position could not be loaded.");
  const step = euchreLearningSteps(action)[position].followUp;
  if (!step) throw Error("This Euchre review has no follow-up position.");
  return independentReviewStep<EuchreExerciseStep>({ ...step, linked: undefined });
}
export const euchreReviewAdapter: LearningReviewAdapter = {
  positions: Object.fromEntries(euchreTopics.map(topic => [topic.action, 3])),
  load(decision, seed) {
    if (!euchreTopics.some(topic => topic.id === decision.skillId && topic.action === decision.action))
      throw Error("This Euchre review topic could not be loaded.");
    euchreReviewStep(decision.action, decision.position);
    return { seed, position: decision.position };
  }
};
