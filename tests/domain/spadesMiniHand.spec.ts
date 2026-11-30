import { expect, test } from "@playwright/test";
import { createSpadesMiniHand, savedTrumpGoalMet, spadesMiniHandComplete, transitionSpadesMiniHand as act } from "../../src/domain/spadesMiniHand";
import { spadesBooksForSide, spadesPlayerSideSeats, spadesTrickCounts } from "../../src/domain/spadesScoring";
import { trickWinner } from "../../src/domain/trickTakingRules";
import { spadesMiniHandPrompt, spadesMiniHandReview } from "../../src/lessons/spades/miniHand";

test("the same first book can leave a trump for later or change the leader", () => {
  const first = createSpadesMiniHand();
  expect(first.playStarted).toBe(true);
  expect(first.bids.You).toBeGreaterThan(0);
  expect(first.bids.Tutor).toBeGreaterThan(0);
  expect(first.fullHand.currentTrick).toHaveLength(3);
  expect(trickWinner(first.fullHand.currentTrick, "S")).toMatchObject({ seat: "Tutor", card: { id: "KD" } });
  expect(first.fullHand.playerHand.every(card => card.suit !== "D")).toBe(true);
  expect(spadesMiniHandPrompt(first.fullHand, 1)).not.toContain("3♠");
  const books = (session: typeof first) => spadesBooksForSide(spadesTrickCounts(session.fullHand.completedTricks), session.bids, spadesPlayerSideSeats).won;
  for (const [firstCard, secondCard, winner, count, goal, feedback] of [
    ["2C", "5S", "Tutor", 2, true, "your saved 5♠"],
    ["3H", "9S", "Tutor", 2, true, "your saved 9♠"],
    ["2C", "3H", "Tutor", 1, false, "You saved your spades, but"],
    ["5S", "2C", "You", 1, false, "One book, but"],
    ["5S", "AC", "You", 2, false, "Two books, but"],
  ] as const) {
    const review = act(first, { type: "play-card", cardId: firstCard });
    expect(review.fullHand.completedTricks[0].winner).toBe(winner);
    expect(books(review)).toBe(1);
    expect(act(review, { type: "play-card", cardId: secondCard })).toBe(review);
    const next = act(review, { type: "next-trick" });
    expect(next.fullHand.currentTrick.map(play => play.card.id)).toEqual(winner === "Tutor" ? ["AD", "3S"] : []);
    expect(next.fullHand.playerHand.some(card => card.id === "5S")).toBe(winner === "Tutor");
    const last = act(next, { type: "play-card", cardId: secondCard });
    expect(books(last)).toBe(count);
    expect(savedTrumpGoalMet(last.fullHand.completedTricks)).toBe(goal);
    expect(spadesMiniHandReview(last.fullHand, last.fullHand.completedTricks[1], 2)).toContain(feedback);
    expect(spadesMiniHandComplete(last)).toBe(false);
    const done = act(last, { type: "next-trick" });
    expect(spadesMiniHandComplete(done)).toBe(true);
    expect(act(done, { type: "play-card", cardId: done.fullHand.legalCardIds[0] })).toBe(done);
    expect(done.results).toHaveLength(0);
  }
});
