import { expect, test } from "@playwright/test";
import { standardDeck } from "../../src/domain/deck";
import { bestMeldLayout } from "../../src/domain/rummyMelds";
import { createGinLearningTurn, ginLearningRecommendation } from "../../src/domain/ginRummyLearning";
import { ginDiscardChoices } from "../../src/domain/ginRummyPolicy";
import { scoreGinDeadwood } from "../../src/domain/ginRummyRules";
import { createGinSession, ginComplete, scoreGinHand, transitionGinSession } from "../../src/domain/ginRummySession";
import { ginExerciseAnswer, ginExerciseChoices, ginExercisePrompt, ginLearningSteps } from "../../src/lessons/gin-rummy/exercises";
import { evaluateGinFinishing } from "../../src/lessons/gin-rummy/finishing";
import { ginDefinitionFor } from "../../src/games/ginRummy";

test("knock timing uses actual melds and only hypothetical future draws", () => {
  const steps = ginLearningSteps("knock-timing");
  expect(steps.map(step => evaluateGinFinishing(step.hand, step.finishing!).correct)).toEqual(["knock", "7C", "8"]);
  expect(steps.map(step => evaluateGinFinishing(step.followUp!.hand, step.followUp!.finishing!).correct)).toEqual(["knock", "8D", "4"]);
  for (const base of steps) for (const step of [base, base.followUp!]) {
    const position = step.finishing!;
    if (position.kind !== "gin-draw") continue;
    expect(new Set([...step.hand, ...position.candidates].map(card => card.id)).size).toBe(12);
    const good = position.candidates.filter(draw => ginDiscardChoices([...step.hand, draw])[0].layout.points === 0);
    expect(good).toHaveLength(1);
    expect(ginExerciseAnswer("knock-timing", step, good[0].id).good).toBe(true);
    expect(ginExercisePrompt("knock-timing", step)).toContain("hypothetical");
  }
  expect(ginExerciseAnswer("knock-timing", steps[0], "gin")).toMatchObject({ good: false, illegal: true });
  expect(ginExerciseAnswer("knock-timing", steps[0], "discard")).toMatchObject({ good: false, illegal: false });
});

test("late-stock lessons agree with live discard and knock transitions", () => {
  const steps = ginLearningSteps("late-stock");
  for (const base of steps) for (const step of [base, base.followUp!]) {
    const position = step.finishing!;
    if (position.kind !== "stock") throw Error("Expected a stock position");
    const [upcard, drawn] = standardDeck().filter(card => !step.hand.some(c => c.id === card.id));
    const turn = transitionGinSession(createGinLearningTurn(step.hand, upcard, drawn), { type: "draw", source: "stock" });
    // Move the unused portion below the discard pile to construct the late-deal position.
    turn.hand.discards.unshift(...turn.hand.stock.splice(position.stockCount));
    const discard = transitionGinSession(turn, { type: "discard", cardId: drawn.id });
    const result = evaluateGinFinishing(step.hand, position);
    if (position.question === "discard") expect(result.correct).toBe(discard.hand.result?.kind === "draw" ? "draw" : "continue");
    else {
      const finish = transitionGinSession(turn, { type: "discard", cardId: drawn.id, knock: true });
      expect(result.correct).toBe(bestMeldLayout(step.hand).points ? "knock" : "gin");
      expect(finish.hand.result?.kind).not.toBe("draw");
      expect(discard.hand.result?.kind).toBe("draw");
    }
    if (discard.hand.result?.kind === "draw") {
      expect(discard.scores).toEqual([0, 0]);
      expect(ginLearningRecommendation({ session: discard, review: null, moments: [] })).toBe("late-stock");
    }
  }
});

test("conditional match outcomes are profile-specific and exclude end-of-game bonuses", () => {
  for (const profile of ["classic", "american"] as const) {
    const settings = { profile }, steps = ginLearningSteps("match-pressure", settings);
    const expected = profile === "classic" ? ["you", "continue", "barbu", "discard"] : ["you", "barbu", "barbu", "discard"];
    expect(steps.map(step => evaluateGinFinishing(step.hand, step.finishing!, settings).correct)).toEqual(expected);
    for (const base of steps) for (const step of [base, base.followUp!]) {
      const position = step.finishing!;
      if (position.kind === "protect-score") {
        expect(position.scores[1] + scoreGinDeadwood(bestMeldLayout(step.hand).points, bestMeldLayout(step.hand).points, settings).points).toBeGreaterThanOrEqual(100);
        expect(ginExerciseAnswer("match-pressure", step, "discard")).toMatchObject({ good: true, illegal: false });
        expect(ginExerciseAnswer("match-pressure", step, "knock")).toMatchObject({ good: false, illegal: false });
        continue;
      }
      if (position.kind !== "match") throw Error("Expected match position");
      const score = scoreGinDeadwood(bestMeldLayout(step.hand).points, position.defending, settings);
      const winner = score.knockerWins ? 0 : 1, scores: [number, number] = [...position.scores];
      scores[winner] += score.points;
      const correct = ginComplete({ ...createGinSession(1, settings), scores }) ? winner === 0 ? "you" : "barbu" : "continue";
      expect(ginExerciseChoices("match-pressure", step).filter(choice => ginExerciseAnswer("match-pressure", step, choice.id).good).map(choice => choice.id)).toEqual([correct]);
    }
    expect(ginDefinitionFor(settings).learnSteps.at(-1)?.id).toBe(profile === "classic" ? "gin-match-pressure" : "gin-american-match-pressure");
    for (const action of ["settlement", "finish-score"]) for (const step of ginLearningSteps(action, settings)) {
      const { knocker, opponentHand } = step.settlement!;
      const hand = scoreGinHand([step.hand, opponentHand], knocker, settings);
      const score = scoreGinDeadwood(hand.layouts[knocker].points, hand.layouts[knocker === 0 ? 1 : 0].points, settings);
      expect(score).toEqual({ kind: hand.kind, points: hand.points, knockerWins: hand.winner === knocker });
    }
    expect(scoreGinDeadwood(0, 0, settings).knockerWins).toBe(true);
    expect(() => scoreGinDeadwood(11, 20, settings)).toThrow(/10/);
  }
});
