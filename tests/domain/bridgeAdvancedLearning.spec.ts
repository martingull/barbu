import { expect, test } from "@playwright/test";
import { legalCards, trickWinner } from "../../src/domain/trickTakingRules";
import { trickTakingSeats as seats } from "../../src/domain/trickTakingScore";
import { bridgeLearningSteps, bridgeChoiceSteps } from "../../src/lessons/bridge/learning";
import { drillDecision, drillTableCards } from "../../src/lessons/drillDecision";
import type { Suit } from "../../src/domain/types";

test("trump lessons have valid visible cards, legal answers and trump-aware trick results", () => {
  for (const topic of ["suit-declarer", "suit-defense"] as const) {
    for (const [index, original] of bridgeLearningSteps(topic).entries()) {
      for (const [variant, step] of [original, original.followUp!].entries()) {
        const { trick, playingSeat = "You" } = step;
        const visible = [...trick.hand, ...trick.tableBeforeChoice.map(play => play.card), ...(step.referenceHand?.cards ?? [])];
        expect(new Set(visible.map(card => card.id)).size, step.scenarioId).toBe(visible.length);
        expect(trick.legalCardIds).toEqual(legalCards(trick.hand, trick.tableBeforeChoice[0]?.card.suit).map(card => card.id));
        const good = trick.hand.filter(card => drillDecision(step, card).result.clean);
        expect(good.length).toBeGreaterThan(0);
        expect(good.every(card => trick.legalCardIds.includes(card.id))).toBe(true);
        if (step.choiceMode === "select") {
          expect(trick.tableBeforeChoice).toHaveLength(0);
          continue;
        }
        for (const card of good) {
          const table = drillTableCards(step, card);
          expect(table).toHaveLength(4);
          expect(table.map(play => play.seat)).toEqual([1, 2, 3, 4].map(offset => seats[(seats.indexOf(playingSeat) + offset) % 4]));
          const trump: Suit = variant === 0 ? "S" : "H";
          const winner = trickWinner(table, trump)!;
          const expectedSeat = topic === "suit-declarer" && index === 1 ? "Tutor"
            : topic === "suit-defense" && index === 3 ? "You" : "Tutor";
          expect(winner.seat).toBe(expectedSeat);
          expect(step.breakdownByCard![card.id].rows.find(row => row.label === "Trick winner")?.value).toContain(winner.card.rank);
        }
      }
    }
  }
});

test("duplicate score exercises use canonical scores and distinct answer choices", () => {
  const expected = [["+170", "+110"], ["+400", "+420"], ["+620", "+630"], ["-50", "-200"], ["-300", "-500"], ["+470", "+870"]];
  for (const [index, original] of bridgeChoiceSteps("score").entries()) {
    expect([original.correct, original.followUp!.correct]).toEqual(expected[index]);
    for (const step of [original, original.followUp!]) {
      const choices = step.options.map(option => option.id);
      expect(new Set(choices).size).toBe(choices.length);
      expect(choices).toContain(step.correct);
      expect(step.hand).toHaveLength(0);
    }
  }
});

test("loser-counting exercises distinguish allowed, likely and removable losers", () => {
  const steps = bridgeChoiceSteps("loser-plan");
  expect(steps.map(step => step.correct)).toEqual(["3", "1", "1"]);
  expect(steps.map(step => step.followUp!.correct)).toEqual(["4", "2", "2"]);
});
