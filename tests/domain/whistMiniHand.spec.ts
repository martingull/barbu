import { expect, test } from "@playwright/test";
import { createWhistMiniHand, transitionWhistMiniHand as act, whistMiniHandComplete, whistReturnGoalMet } from "../../src/domain/whistMiniHand";
import { whistLearningPosition } from "../../src/domain/whistLearning";
import { whistMiniHandReview } from "../../src/lessons/whist/miniHand";

test("winning third hand earns a real choice of suit on the next trick", () => {
  const first = createWhistMiniHand();
  expect(whistLearningPosition(first.fullHand).trump).toBe("H");
  expect(first.fullHand.currentTrick.map(play => [play.seat, play.card.id])).toEqual([["Tutor", "3C"], ["Right", "2C"]]);
  expect(act(first, { type: "play-card", cardId: "4S" })).toBe(first);
  const low = act(first, { type: "play-card", cardId: "4C" });
  expect(low.fullHand.completedTricks[0].winner).toBe("Left");
  const following = act(low, { type: "next-trick" });
  expect(following.fullHand.currentTrick[0]).toMatchObject({ seat: "Left", card: { id: "AS" } });
  expect(following.fullHand.legalCardIds).toContain("4S");
  expect(act(following, { type: "play-card", cardId: "6C" })).toBe(following);

  const won = act(first, { type: "play-card", cardId: "AC" });
  expect(won.fullHand.completedTricks[0].winner).toBe("You");
  expect(act(won, { type: "play-card", cardId: "4C" })).toBe(won);
  const second = act(won, { type: "next-trick" });
  expect(second.fullHand.currentTrick).toEqual([]);
  expect(second.fullHand.playerHand.some(card => card.id === "AC")).toBe(false);
  expect(new Set(second.fullHand.legalCardIds)).toEqual(new Set(second.fullHand.playerHand.map(card => card.id)));
  for (const [cardId, winner, feedback] of [
    ["4C", "Tutor", "Your side: 2 of 2. You returned clubs. Barbu wins with K♣."],
    ["4S", "Right", "Your side: 1 of 2. You won the lead but switched to spades. Try leading a club back."]
  ]) {
    const review = act(second, { type: "play-card", cardId });
    expect(review.fullHand.completedTricks[1].winner).toBe(winner);
    expect(whistReturnGoalMet(review.fullHand.completedTricks)).toBe(cardId === "4C");
    expect(whistMiniHandReview(review.fullHand, review.fullHand.completedTricks[1], 2)).toBe(feedback);
    expect(whistMiniHandComplete(review)).toBe(false);
    const done = act(review, { type: "next-trick" });
    expect(whistMiniHandComplete(done)).toBe(true);
    expect(act(done, { type: "play-card", cardId: done.fullHand.legalCardIds[0] })).toBe(done);
    expect(done.results).toEqual([]);
  }
});
