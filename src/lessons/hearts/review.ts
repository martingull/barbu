import type { HeartsPracticeFocus } from "../../domain/heartsPractice";
import { independentReviewStep, type LearningReviewAdapter } from "../learningReview";
import { heartsPracticeSteps, heartsPassingSteps } from "./exercises";
import { heartsIntroductionSteps } from "./introduction";
import { heartsStrategyTopics } from "../../games/hearts";
import { heartsStrategySteps, isHeartsStrategyAction } from "./strategy";

const focuses: Record<string, HeartsPracticeFocus> = {
  queen: "queen-danger", avoid: "avoid-hearts", break: "break-hearts", moon: "stop-moon", score: "score-hand"
};
export function heartsPassReviewStep(seed: number, position: number) {
  const step = heartsPassingSteps(seed)[position];
  if (!step?.followUp) throw Error("This passing review could not be loaded.");
  return independentReviewStep(step.followUp);
}
export const heartsReviewAdapter: LearningReviewAdapter = {
  positions: { object: 5, pass: 3, queen: 3, avoid: 3, break: 3, moon: 3, score: 3,
    ...Object.fromEntries(heartsStrategyTopics.map(({ action }) => [action, heartsStrategySteps(action).length])) },
  load(decision, seed) {
    if (decision.action === "pass") return { seed, position: decision.position };
    const pool = decision.action === "object" ? heartsIntroductionSteps(seed)
      : isHeartsStrategyAction(decision.action) ? heartsStrategySteps(decision.action)
      : focuses[decision.action] ? heartsPracticeSteps(seed, focuses[decision.action]) : [];
    const step = pool[decision.position];
    if (!step?.followUp) throw Error("This Hearts review could not be loaded.");
    return independentReviewStep(step.followUp);
  }
};
