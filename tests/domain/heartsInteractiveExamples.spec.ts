import { expect, test } from "@playwright/test";
import { heartsQueenExamples } from "../../src/lessons/hearts/interactiveExamples";
import { heartsLearningDecision } from "../../src/domain/heartsLearning";
import { drillDecision, drillTableCards } from "../../src/lessons/drillDecision";
import { heartsPracticeSteps } from "../../src/lessons/hearts/exercises";
import { heartsPoints } from "../../src/domain/heartsRules";
import { trickWinner } from "../../src/domain/trickTakingRules";
import { scoreSeatLabel } from "../../src/presentation/scorePresentation";

test("contrasting queen examples teach when to discard and when to hold", () => {
  const [safe, unsafe] = heartsQueenExamples();
  expect(safe.trick.hand).toEqual(unsafe.trick.hand);
  for (const [step, correct] of [[safe, "QS"], [unsafe, "4S"]] as const) {
    expect(step.trick.legalCardIds).toEqual(["4S", "QS"]);
    expect(step.teaching?.guidance).toBeUndefined();
    for (const card of step.trick.hand) {
      const decision = heartsLearningDecision(step.trick.tableBeforeChoice, step.trick.hand, card);
      const table = drillTableCards(step, card);
      expect(drillDecision(step, card).result.clean).toBe(card.id === correct);
      expect(table).toHaveLength(decision.legal ? 4 : 3);
      expect(new Set(table.map(play => play.card.id)).size).toBe(table.length);
      expect(step.winningCardByChoice?.[card.id]).toBe(decision.legal ? decision.winner.card.id : undefined);
      if (decision.legal) {
        const values = step.contextSummaryAfterByCard![card.id].map(item => item.value);
        expect(values[1]).toBe(String(decision.winner.seat === "You" ? decision.points : 0));
        expect(values[2]).toBe(String(decision.points));
      }
    }
  }
  expect(drillDecision(safe, safe.trick.hand[0]).result.outcome).toBe("risky");
  expect(drillDecision(unsafe, unsafe.trick.hand[1]).result.outcome).toBe("penalty");
});

test("queen examples, practice and companions retain the same header and penalty summary", () => {
  for (const seed of [0, 1, 2, 8, Number.MAX_SAFE_INTEGER]) {
    const practice = heartsPracticeSteps(seed, "queen-danger");
    for (const step of [...heartsQueenExamples(), ...practice, ...practice.map(step => step.followUp!)]) {
      expect(step.title).toBe("Queen of Spades");
      expect(step.contextSummary?.map(item => item.label)).toEqual(["Trick winner", "Your points", "Trick points"]);
      for (const card of step.trick.hand) {
        if (!step.trick.legalCardIds.includes(card.id)) {
          expect(step.winningCardByChoice?.[card.id]).toBeUndefined();
          expect(step.contextSummaryAfterByCard?.[card.id]).toBeUndefined();
          continue;
        }
        const trick = drillTableCards(step, card);
        const winner = trickWinner(trick)!;
        const points = trick.reduce((sum, play) => sum + heartsPoints(play.card), 0);
        expect(step.winningCardByChoice?.[card.id]).toBe(winner.card.id);
        expect(step.contextSummaryAfterByCard?.[card.id].map(item => item.value)).toEqual([
          scoreSeatLabel(winner.seat), String(winner.seat === "You" ? points : 0), String(points)
        ]);
      }
    }
  }
});
