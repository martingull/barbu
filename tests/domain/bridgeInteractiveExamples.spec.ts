import { expect, test } from "@playwright/test";
import { bridgeDeclarerExamples } from "../../src/lessons/bridge/interactiveExamples";
import { bridgeLearningSteps } from "../../src/lessons/bridge/learning";
import { legalCards, trickWinner } from "../../src/domain/trickTakingRules";
import { standardDeck } from "../../src/domain/deck";
import { drillDecision, drillTableCards } from "../../src/lessons/drillDecision";
import type { Seat, TableCard } from "../../src/domain/types";

const deck = standardDeck();
const card = (id: string) => deck.find(item => item.id === id)!;

test("Bridge declarer examples reach nine tricks only by keeping the right entry", () => {
  const [unblock, preserve] = bridgeDeclarerExamples();
  expect(unblock.trick.hand).toEqual(preserve.trick.hand);
  expect(unblock.trick.tableBeforeChoice).toEqual(preserve.trick.tableBeforeChoice);
  for (const [step, keepKing] of [[unblock, false], [preserve, true]] as const) {
    for (const choice of ["KS", "2S"]) {
      const good = keepKing ? choice === "2S" : choice === "KS";
      expect(drillDecision(step, card(choice)).result.clean).toBe(good);
      const hands: Record<Seat, string[]> = {
        You: ["KS", "2S", "4D"], Tutor: ["AS", ...step.referenceHand!.cards.map(card => card.id)],
        Left: keepKing ? ["5S", "QS", "5D"] : ["5S", "5D", "6C"], Right: ["3S", "6D", "7C"]
      };
      const seats: Seat[] = ["Tutor", "Right", "You", "Left"];
      const complete = (leader: Seat, ids: string[]): TableCard[] => ids.map((id, index) => ({ seat: seats[(seats.indexOf(leader) + index) % 4], card: card(id) }));
      const line = [drillTableCards(step, card(choice)),
        keepKing ? complete("Tutor", ["4S", "7C", choice === "KS" ? "2S" : "KS", "QS"])
          : complete("Tutor", ["QS", "7C", choice === "KS" ? "2S" : "KS", "6C"]),
        keepKing ? good ? complete("You", ["4D", "5D", "AD", "6D"]) : complete("Left", ["5D", "AD", "6D", "4D"])
          : good ? complete("Tutor", ["4S", "6D", "4D", "5D"]) : complete("You", ["4D", "5D", "4S", "6D"])
      ];
      expect(new Set(Object.values(hands).flat()).size).toBe(12);
      let leader: Seat = "Left", won = 6;
      for (const trick of line) {
        expect(trick[0].seat).toBe(leader);
        for (const play of trick) {
          expect(legalCards(hands[play.seat].map(card), trick[0].card.suit).map(card => card.id)).toContain(play.card.id);
          hands[play.seat] = hands[play.seat].filter(id => id !== play.card.id);
        }
        leader = trickWinner(trick)!.seat;
        if (leader === "You" || leader === "Tutor") won++;
      }
      expect(won).toBe(good ? 9 : 8);
    }
  }
});

test("Bridge only highlights real completed tricks, preserving separate dummy cards", () => {
  const practice = bridgeLearningSteps("declarer");
  for (const step of [...bridgeDeclarerExamples(), ...practice, ...practice.map(step => step.followUp!)]) {
    expect(step.referenceHand).toBeDefined();
    for (const choice of step.trick.hand) {
      const table = drillTableCards(step, choice);
      const winner = !step.choiceMode && step.trick.legalCardIds.includes(choice.id) && table.length === 4 ? trickWinner(table) : undefined;
      expect(step.winningCardByChoice?.[choice.id]).toBe(winner?.card.id);
      expect(step.referenceHand!.cards.every(other => other.id !== choice.id)).toBe(true);
    }
  }
});
