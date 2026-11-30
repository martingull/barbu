import { expect, test } from "@playwright/test";
import { createCanastaPileMiniHand } from "../../src/domain/canastaMiniHand";
import { canastaPickupPair, transitionCanastaSession } from "../../src/domain/canastaSession";
import { advanceCribbageOpponent, cribbageLegalCards } from "../../src/domain/cribbage";
import { createCribbagePegMiniHand, playMiniPeg } from "../../src/domain/cribbageMiniHand";

test("a natural pair cannot take the pile until the opening is legal", () => {
  const start = createCanastaPileMiniHand(), hand = start.hand.hands[0];
  const rank = (r: string) => hand.filter(c => c.rank === r).map(c => c.id);
  const pair = rank("K"), fours = { rank: "4", cardIds: rank("4") };
  const aces = { rank: "A", cardIds: [...rank("A"), ...rank("Joker")] };
  expect(() => canastaPickupPair(start.hand, [pair[0], ...rank("Joker")])).toThrow("two natural");
  expect(() => transitionCanastaSession(start, { type: "pickup", pair, groups: [aces] })).toThrow("125 points");
  const opened = transitionCanastaSession(start, { type: "pickup", pair, groups: [fours, aces] });
  expect(start.hand.discards).toHaveLength(3);
  expect(opened.hand.discards).toHaveLength(0);
  expect(opened.hand.hands[0]).toEqual(expect.arrayContaining(start.hand.discards.slice(0, -1)));
  expect(opened.hand.sides[0].opened).toBe(true);
  expect(opened.hand.sides[0].melds.find(m => m.rank === "K")!.cards.map(c => c.id)).toEqual([...pair, start.hand.discards.at(-1)!.id]);
});

test("fifteen and thirty-one peg two each, and only the latter resets this count", () => {
  const start = createCribbagePegMiniHand();
  for (const card of cribbageLegalCards(start)) expect(playMiniPeg(start, card).met).toBe(card === "5S");
  const first = playMiniPeg(start, "5S");
  expect(first).toMatchObject({ before: 10, goal: 15, score: { total: 15, points: 2 }, next: { game: { count: 15 } } });
  const next = advanceCribbageOpponent(first.next);
  expect(() => playMiniPeg(next, "KD")).toThrow();
  expect(playMiniPeg(next, "3H").met).toBe(false);
  const end = playMiniPeg(next, "7D");
  expect(end).toMatchObject({ before: 24, goal: 31, met: true, score: { total: 31, points: 2 }, next: { game: { count: 0 } } });
  expect(end.next.game.scores[start.player] - start.game.scores[start.player]).toBe(4);
});
