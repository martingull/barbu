import type { ReviewDecision } from "../domain/learningReview";
import type { DrillStep } from "./drillDecision";

export type ReviewExercise = DrillStep | { seed: number; position: number };
export type LearningReviewAdapter = {
  positions: Readonly<Record<string, number>>;
  load: (decision: ReviewDecision, seed: number) => ReviewExercise;
};

export function independentReviewStep<T extends { teaching?: unknown; followUp?: T }>(step: T): T {
  return { ...step, teaching: { stage: "independent" }, followUp: undefined };
}
