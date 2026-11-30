import { barbuDef } from "../../games/barbu";
import { independentReviewStep, type LearningReviewAdapter } from "../learningReview";
import { barbuLearningSteps } from "./learning";

export const barbuReviewAdapter: LearningReviewAdapter = {
  positions: Object.fromEntries(barbuDef.learnSteps.filter(step => step.lessonId).map(step => [step.exerciseAction ?? step.action, 3])),
  load(decision) {
    const topic = barbuDef.learnSteps.find(step => step.id === decision.skillId);
    if (!topic?.lessonId || decision.action !== (topic.exerciseAction ?? topic.action)
      || !Number.isInteger(decision.position) || decision.position < 0 || decision.position >= 3)
      throw Error("This Barbu review position could not be loaded.");
    const step = barbuLearningSteps(topic.lessonId)[decision.position].followUp;
    if (!step) throw Error("This Barbu review has no follow-up position.");
    // Reinforcement tips contain the answer; independent review shows them only after a choice.
    return independentReviewStep({ ...step, trick: { ...step.trick, emptyExplanation: "" } });
  }
};
