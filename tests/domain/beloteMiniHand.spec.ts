import { expect, test } from "@playwright/test";
import { createBeloteMiniHand, transitionBeloteMiniHand, beloteTensGoalMet } from "../../src/domain/beloteMiniHand";
import { legalBeloteCards } from "../../src/domain/beloteRules";
import type { BeloteSession } from "../../src/domain/beloteSession";

test("the two tens transfer ten real card points each; only protecting both earns credit", () => {
  const legal = ({ hand }: BeloteSession) => legalBeloteCards(hand.hands[2], hand.currentTrick, hand.contract!.trump, 2).map(c => c.id).sort();
  const initial = createBeloteMiniHand();
  expect(initial.hand.contract?.trump).toBe("D");
  expect(legal(initial)).toEqual(["10S", "7S"]);
  for (const spade of legal(initial)) {
    const first = transitionBeloteMiniHand(initial, { type: "play-card", cardId: spade });
    expect(first.hand.completedTricks[0]).toMatchObject({ winner: 0, points: spade === "10S" ? 23 : 13 });
    const next = transitionBeloteMiniHand(first, { type: "next-trick" });
    expect(legal(next)).toEqual(["10C", "8C"]);
    for (const club of legal(next)) {
      const end = transitionBeloteMiniHand(next, { type: "play-card", cardId: club });
      expect(end.hand.completedTricks[1].winner).toBe(3);
      expect(beloteTensGoalMet(end.hand)).toBe(spade === "10S" && club === "8C");
      expect(transitionBeloteMiniHand(end, { type: "next-trick" })).toBe(end);
    }
  }
});
