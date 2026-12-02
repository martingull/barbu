import { expect, test } from "@playwright/test";
import { canastaCompletedMoments, canastaDiscardComparison, canastaDiscardLearning, canastaDiscardGoalMet,
  createCanastaGuidedSession, transitionCanastaGuidedSession } from "../../src/domain/canastaLearning";
import { canastaObservation, chooseCanastaAction } from "../../src/domain/canastaPolicy";
import { canastaComplete, legalCanastaDiscards, transitionCanastaSession } from "../../src/domain/canastaSession";
import { canastaLearningSteps, canastaExerciseChoices, answerCanastaExercise } from "../../src/lessons/canasta/exercises";
import { canastaGuidedRecommendation } from "../../src/features/canasta/canastaGuidance";
import { saveCanastaSession, restoreCanastaSession } from "../../src/persistence/canastaSave";

test("discard comparisons use legal choices and the exact public commitments in the position", () => {
  for (const step of canastaLearningSteps("discard-plan").flatMap(step => [step, step.followUp!])) {
    const before = structuredClone(step.session), observation = canastaObservation(step.session);
    const correct = canastaExerciseChoices("discard-plan", step).filter(choice => answerCanastaExercise("discard-plan", step, choice.id).good);
    expect(correct.length).toBeGreaterThan(0);
    for (const card of legalCanastaDiscards(step.session.hand)) {
      if (correct.some(choice => choice.id === card.id)) continue;
      const comparison = canastaDiscardComparison(observation, card.id);
      expect(comparison?.kind).toBe(step.discardGoal);
      expect(correct.map(choice => choice.id)).toContain(comparison?.alternative.card.id);
      expect(canastaDiscardGoalMet(comparison!.alternative, step.discardGoal!)).toBe(true);
      expect(canastaDiscardLearning(observation, comparison!.alternative.card.id)?.legal).toBe(true);
      const hiddenChanged = structuredClone(step.session);
      hiddenChanged.hand.hands[1].reverse(); hiddenChanged.hand.stock.reverse(); hiddenChanged.initialSeed++;
      expect(canastaDiscardComparison(canastaObservation(hiddenChanged), card.id)).toEqual(comparison);
    }
    expect(step.session).toEqual(before);
  }
});

test("completed action logs reproduce guided moments, including after save restoration", () => {
  let compared = 0;
  for (const seed of [2, 9, 31]) {
    let state = createCanastaGuidedSession(seed);
    expect(canastaCompletedMoments(state.session)).toEqual([]);
    for (let count = 0; count < 500 && state.session.hand.phase !== "complete"; count++) {
      if (state.review) state = transitionCanastaGuidedSession(state, { type: "continue" });
      const observation = canastaObservation(state.session);
      const action = chooseCanastaAction(observation);
      if (action.type === "next") throw Error("Unexpected next hand.");
      const missed = action.type === "discard" ? legalCanastaDiscards(state.session.hand).find(card => canastaDiscardComparison(observation, card.id)) : undefined;
      state = transitionCanastaGuidedSession(state, missed ? { type: "discard", cardId: missed.id } : action);
    }
    expect(state.session.hand.phase).toBe("complete");
    const before = structuredClone(state.session);
    const restored = restoreCanastaSession(saveCanastaSession(state.session, "2026-12-02"));
    expect(canastaCompletedMoments(restored)).toEqual(state.moments);
    expect(canastaCompletedMoments(state.session)).toEqual(state.moments);
    expect(state.session).toEqual(before);
    if (state.moments.some(moment => moment.comparison)) {
      compared++;
      expect(canastaGuidedRecommendation(state.moments).action).toBe("discard-plan");
    }
    if (!canastaComplete(state.session)) {
      let next = transitionCanastaSession(state.session, { type: "next", seed: seed + 1 });
      let playerMoves = 0;
      for (let count = 0; count < 500 && next.hand.phase !== "complete"; count++) {
        if (next.hand.turn === 0) playerMoves++;
        next = transitionCanastaSession(next, chooseCanastaAction(canastaObservation(next)));
      }
      expect(next.hand.phase).toBe("complete");
      expect(canastaCompletedMoments(next)).toHaveLength(playerMoves);
    }
  }
  expect(compared).toBeGreaterThan(0);
});
