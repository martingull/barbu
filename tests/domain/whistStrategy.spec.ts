import { expect, test } from "@playwright/test";
import { standardDeck } from "../../src/domain/deck";
import { cardRank, legalCards, trickWinner } from "../../src/domain/trickTakingRules";
import { whistOutsideSuit, type WhistLearningPosition } from "../../src/domain/whistLearning";
import { whistOddTricksForSide } from "../../src/domain/whistScoring";
import { whistStrategyTopics } from "../../src/games/whist";
import { whistLearningSteps } from "../../src/lessons/whist/learning";
import { whistStrategyPositions } from "../../src/lessons/whist/strategy";
import { drillDecision, drillTableCards } from "../../src/lessons/drillDecision";
import { whistGuidance } from "../../src/features/whist/whistGuidance";
import type { CompletedHandTrick } from "../../src/domain/types";

const cards = (ids: string) => ids ? ids.split(" ").map(id => standardDeck().find(card => card.id === id)!) : [];

test("advanced Whist positions use legal cards, distinct companions and no invented continuations", () => {
  const ids = new Set<string>();
  for (const { action } of whistStrategyTopics) {
    const steps = whistLearningSteps(action), [base, companions] = whistStrategyPositions[action];
    expect(steps.length).toBe(base.length);
    expect(companions.length).toBe(base.length);
    expect(steps.map(step => step.teaching?.stage)).toEqual(["worked", "supported", ...Array(steps.length - 2).fill("independent")]);
    for (const [index, step] of steps.entries()) for (const [example, spec] of [[step, base[index]], [step.followUp!, companions[index]]] as const) {
      expect(ids.has(example.scenarioId!)).toBe(false);
      ids.add(example.scenarioId!);
      const hand = example.trick.hand, table = example.trick.tableBeforeChoice;
      const visible = [...hand, ...table.map(item => item.card), ...cards(spec.played ?? "")];
      expect(new Set(visible.map(card => card.id)).size).toBe(visible.length);
      expect(example.trick.legalCardIds).toEqual(legalCards(hand, table[0]?.card.suit).map(card => card.id));
      expect(hand.filter(card => drillDecision(example, card).result.clean).map(card => card.id)).toEqual(spec.good);
      expect(example.trick.tableAfterChoice).toEqual([]);
      for (const card of hand) {
        const after = drillTableCards(example, card);
        if (example.choiceMode || !example.trick.legalCardIds.includes(card.id)) expect(after).toEqual(table);
        else {
          expect(after).toHaveLength(4);
          const winner = trickWinner(after, spec.trump)!;
          expect(example.breakdownByCard![card.id].rows.find(row => row.label === "Winner")!.value).toContain(({ Tutor: "North", Right: "East", You: "South", Left: "West" } as const)[winner.seat]);
        }
      }
    }
  }
});

test("promoted winners and trump-count positions agree with public card memory", () => {
  for (const set of whistStrategyPositions.winners) for (const position of set) {
    const hand = cards(position.hand), played = cards(position.played ?? "");
    for (const id of position.good) {
      const winner = hand.find(card => card.id === id)!;
      expect(whistOutsideSuit(hand, played, winner.suit).every(card => cardRank(card) < cardRank(winner))).toBe(true);
    }
  }
  for (const positions of whistStrategyPositions["trump-control"]) {
    const position = positions[1], hand = cards(position.hand), played = cards(position.played ?? "");
    expect(whistOutsideSuit(hand, played, position.trump)).toEqual([]);
    expect(whistOutsideSuit(hand, played, hand.find(card => card.id === position.good[0])!.suit).every(card =>
      cardRank(card) < cardRank(hand.find(card => card.id === position.good[0])!))).toBe(true);
  }
  const position: WhistLearningPosition = { playerHand: cards("JC 5C 9D"), legalCardIds: ["JC", "5C", "9D"], currentTrick: [],
    completedTricks: [{ cards: cards("AC KC QC 3C").map((card, i) => ({ card, seat: (["Left", "Tutor", "Right", "You"] as const)[i] })),
      winner: "Left", winnerIndex: 3, penalty: 1, outcome: "won_clean_trick" } satisfies CompletedHandTrick],
    trump: "H", whistDealer: undefined, whistTurnedTrump: undefined };
  expect(whistGuidance(position, "JC").tip).toContain("beats every outside card of its suit");
  expect(whistGuidance(position, "JC").tip).toContain("could still trump it");
  expect(whistGuidance(position, "5C").tip).not.toContain("beats every outside card");
});

test("game-pressure positions teach minimum scores without settling an unfinished hand", () => {
  const steps = whistLearningSteps("game-pressure"), [base, companions] = whistStrategyPositions["game-pressure"];
  for (const [index, step] of steps.entries()) for (const [example, spec] of [[step, base[index]], [step.followUp!, companions[index]]] as const) {
    expect(spec.score!.tricks[0] + spec.score!.tricks[1]).toBe(11);
    expect(example.trick.hand).toHaveLength(2);
    for (const card of example.trick.hand) {
      const winner = trickWinner(drillTableCards(example, card), spec.trump)!;
      const own = winner.seat === "You" || winner.seat === "Tutor";
      const totals = spec.score!.tricks.map((tricks, i) => spec.score!.points[i] + whistOddTricksForSide(tricks + Number(i === (own ? 0 : 1))));
      expect(example.breakdownByCard![card.id].rows.find(row => row.label === "Minimum game points after hand")!.value).toBe(totals.join("–"));
      if (spec.good.includes(card.id)) expect(index < 2 ? totals[0] >= 5 : totals[1] < 5).toBe(true);
    }
  }
});
