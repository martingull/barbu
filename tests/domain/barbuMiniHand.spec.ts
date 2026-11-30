import { expect, test } from "@playwright/test";
import { avoidedTwelfth, barbuMiniComplete, createBarbuMiniHand, transitionBarbuMini as act } from "../../src/domain/barbuMiniHand";

test("No Last Two: the safe trick changes whether the low diamond remains an exit", () => {
  const start = createBarbuMiniHand();
  expect(start.fullHand.trickNumber).toBe(11);
  expect(start.fullHand.playerHand.map(c => c.id)).toEqual(["7D", "AD", "AH"]);
  expect(avoidedTwelfth(start.fullHand)).toBe(false);
  for (const [first, second, success] of [
    ["7D", "AH", false], ["AD", "7D", false], ["AH", "AD", false], ["AH", "7D", true],
  ] as const) {
    const open = act(start, { type: "play-card", cardId: first });
    expect(open.fullHand.completedTricks[10].penalty).toBe(0);
    const next = act(open, { type: "next-trick" });
    if (first === "7D") {
      expect(next.fullHand.currentTrick[0].card.suit).toBe("H");
      expect(act(next, { type: "play-card", cardId: "AD" })).toBe(next);
    }
    const review = act(next, { type: "play-card", cardId: second });
    expect(review.fullHand.completedTricks[11].penalty).toBe(10);
    expect(avoidedTwelfth(review.fullHand)).toBe(success);
    expect(barbuMiniComplete(review)).toBe(false);
    const done = act(review, { type: "next-trick" });
    expect(barbuMiniComplete(done)).toBe(true);
    expect(act(done, { type: "play-card", cardId: done.fullHand.playerHand[0].id })).toBe(done);
  }
});
