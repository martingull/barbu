import type { GinSettings } from "../../domain/ginRummyRules";
import { independentReviewStep, type LearningReviewAdapter } from "../learningReview";
import { ginLearningSteps } from "./exercises";

export function ginReviewStep(action: string, position: number, settings: GinSettings) {
  const step = ginLearningSteps(action, settings)[position];
  if (!step?.followUp) throw Error("This Gin Rummy review could not be loaded.");
  return independentReviewStep(step.followUp);
}
export const ginReviewAdapter: LearningReviewAdapter = {
  positions: { melds: 3, deadwood: 3, draw: 3, turn: 3, knock: 3, gin: 3, settlement: 3 },
  load: (decision, seed) => ({ seed, position: decision.position })
};
