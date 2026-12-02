import type { GinSettings } from "../../domain/ginRummyRules";
import { independentReviewStep, type LearningReviewAdapter } from "../learningReview";
import { ginExercises, ginLearningSteps } from "./exercises";

export function ginReviewStep(action: string, position: number, settings: GinSettings) {
  const step = ginLearningSteps(action, settings)[position];
  if (!step?.followUp) throw Error("This Gin Rummy review could not be loaded.");
  return independentReviewStep(step.followUp);
}
export const ginReviewAdapter: LearningReviewAdapter = {
  positions: Object.fromEntries(Object.entries(ginExercises).map(([action, steps]) => [action, steps.length])),
  load: (decision, seed) => ({ seed, position: decision.position })
};
