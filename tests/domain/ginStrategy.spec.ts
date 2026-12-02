import { expect, test } from "@playwright/test";
import { bestMeldLayout } from "../../src/domain/rummyMelds";
import { ginRulesFor } from "../../src/domain/ginRummyRules";
import { ginLearningSteps, ginExerciseChoices, ginExerciseAnswer, ginExerciseGroups, ginSettlementResult } from "../../src/lessons/gin-rummy/exercises";
import { ginPairCompletions } from "../../src/lessons/gin-rummy/strategy";

test("connections count only possible unseen completions, including blocked cards and suit boundaries", () => {
  const steps = ginLearningSteps("connections");
  for (const [index, step] of steps.entries()) {
    const position = step.comparison!;
    if (position.kind !== "connections") throw Error("Expected pair comparison");
    expect(position.pairs.map(pair => ginPairCompletions(step.hand, pair, position.unavailable).map(card => card.id).sort()))
      .toEqual([[["4C", "7C"], ["9D"]], [["6H"], ["8H", "8S"]], [["3C"], ["10D"]]][index]);
    expect(ginExerciseChoices("connections", step).filter(choice => ginExerciseAnswer("connections", step, choice.id).good).map(choice => choice.id))
      .toEqual([["0"], ["1"], ["equal"]][index]);
  }
});

test("defensive discard positions compare equally cheap discards using only a public pickup", () => {
  for (const base of ginLearningSteps("defence")) for (const step of [base, base.followUp!]) {
    const position = step.comparison!;
    if (position.kind !== "defence") throw Error("Expected defensive discard");
    expect(step.hand).toHaveLength(11);
    expect(step.hand.some(card => card.id === position.pickup.id)).toBe(false);
    expect(position.candidates.every(card => step.hand.some(c => c.id === card.id))).toBe(true);
    const points = position.candidates.map(card => bestMeldLayout(step.hand.filter(c => c.id !== card.id)).points);
    expect(points[0]).toBe(points[1]);
    const completions = position.candidates.map(card => ginPairCompletions(step.hand, [card, position.pickup], []).length);
    expect(completions.filter(count => count === 0)).toHaveLength(1);
    const correct = ginExerciseChoices("defence", step).filter(choice => ginExerciseAnswer("defence", step, choice.id).good);
    expect(correct.map(choice => choice.id)).toEqual([position.candidates[completions.indexOf(0)].id]);
    expect(ginExerciseGroups(step)[0].cards).toEqual([position.pickup]);
  }
});

test("winning finish exercises teach ordinary knocks, gin and both seats in both agreements", () => {
  for (const profile of ["classic", "american"] as const) {
    const steps = ginLearningSteps("finish-score", { profile });
    expect(steps.map(step => ginSettlementResult(step).kind)).toEqual(["knock", "gin", "knock"]);
    for (const base of steps) for (const step of [base, base.followUp!]) {
      const result = ginSettlementResult(step);
      const ids = [...step.hand, ...step.settlement!.opponentHand].map(card => card.id);
      expect(new Set(ids).size).toBe(20);
      expect(result.winner).toBe(step.settlement!.knocker);
      const attacking = result.layouts[step.settlement!.knocker].points;
      const defending = result.layouts[step.settlement!.knocker === 0 ? 1 : 0].points;
      expect(result.points).toBe(defending - attacking + (result.kind === "gin" ? ginRulesFor({ profile }).ginBonus : 0));
      expect(ginExerciseChoices("finish-score", step).filter(choice => ginExerciseAnswer("finish-score", step, choice.id).good)).toHaveLength(1);
    }
  }
});
