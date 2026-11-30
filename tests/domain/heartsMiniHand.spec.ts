import { expect, test } from "@playwright/test";
import { createHeartsMiniHand, heartsMiniHandComplete, transitionHeartsMiniHand, type HeartsMiniHand } from "../../src/domain/heartsMiniHand";
import { heartsLearningSelection } from "../../src/domain/heartsLearning";
import { heartsMiniHandPrompt, heartsMiniHandReview } from "../../src/lessons/hearts/miniHand";

const play = (session: HeartsMiniHand, cardId: string) => transitionHeartsMiniHand(session, { type: "play-card", cardId });
const next = (session: HeartsMiniHand) => transitionHeartsMiniHand(session, { type: "next-trick" });

test("each legal opening play leads to a real choice over the queen penalty", () => {
  const first = createHeartsMiniHand("first-tricks");
  expect(first.fullHand.currentTrick[0].card.id).toBe("2C");
  expect(first.fullHand.legalCardIds.length).toBeGreaterThan(1);
  expect(play(first, "AD")).toBe(first);
  for (const club of first.fullHand.legalCardIds) {
    expect(club.endsWith("C")).toBe(true);
    const review = play(first, club);
    expect(review.fullHandReviewTrickCount).toBe(1);
    expect(review.fullHand.completedTricks[0].penalty).toBe(0);
    expect(play(review, review.fullHand.legalCardIds[0])).toBe(review);
    const second = next(review);
    expect(second.fullHand.currentTrick.map(play => play.card.id)).toEqual(["KD", "10D", "QS"]);
    expect(second.fullHand.playerHand.map(card => card.id)).not.toContain(club);
    for (const diamond of second.fullHand.legalCardIds) {
      const result = play(second, diamond).fullHand.completedTricks[1];
      expect(result.winner).toBe(heartsLearningSelection(second.fullHand, diamond)?.winner.seat);
      expect(result.winner === "You").toBe(diamond === "AD");
      expect(result.penalty).toBe(13);
      expect(heartsMiniHandReview("first-tricks", result, 2)).toContain(diamond === "AD" ? "You win with A♦" : "wins with K♦");
    }
  }
});

test("a riskier choice can change the next leader and the activity stops after three reviewed tricks", () => {
  const second = next(play(createHeartsMiniHand("first-tricks"), "3C"));
  const lead = next(play(second, "AD"));
  const follow = next(play(second, "3D"));
  expect(lead.fullHand.currentTrick).toEqual([]);
  expect(follow.fullHand.currentTrick).toHaveLength(3);
  for (const third of [lead, follow]) {
    const review = play(third, third.fullHand.legalCardIds[0]);
    expect(review.fullHandReviewTrickCount).toBe(3);
    expect(heartsMiniHandComplete(review)).toBe(false);
    const complete = next(review);
    expect(heartsMiniHandComplete(complete)).toBe(true);
    expect(play(complete, complete.fullHand.legalCardIds[0])).toBe(complete);
    expect(complete.fullHand.completedTricks).toHaveLength(3);
  }
  expect(createHeartsMiniHand("first-tricks").fullHand.playerHand).toHaveLength(13);
});

test("the void is a real club void and either discard carries forward into spades", () => {
  const id = "use-void";
  const first = createHeartsMiniHand(id);
  expect(first.priorTricks).toBe(1);
  expect(first.fullHand.completedTricks[0].cards[0].card.id).toBe("2C");
  expect(first.fullHand.currentTrick.map(play => play.card.id)).toEqual(["JC", "9C", "AC"]);
  expect(first.fullHand.playerHand.every(card => card.suit !== "C")).toBe(true);
  expect(first.fullHand.legalCardIds).toHaveLength(first.fullHand.playerHand.length);
  const queen = play(first, "QS");
  const heart = play(first, "9H");
  expect(queen.fullHand.completedTricks[1]).toMatchObject({ winner: "Right", penalty: 13 });
  expect(heart.fullHand.completedTricks[1]).toMatchObject({ winner: "Right", penalty: 1 });
  expect(heartsMiniHandReview(id, queen.fullHand.completedTricks[1], 1)).toContain("couldn't win off-suit");
  expect(heartsMiniHandReview(id, heart.fullHand.completedTricks[1], 1)).toContain("you still hold Q♠");

  const second = next(queen);
  expect(second.fullHand.legalCardIds).not.toContain("QS");
  expect(heartsMiniHandPrompt(id, second.fullHand, 2)).toContain("Q♠ is gone");
  const kept = next(heart);
  expect(kept.fullHand.legalCardIds).toContain("QS");
  expect(heartsMiniHandPrompt(id, kept.fullHand, 2)).toContain("could it win?");
  expect(play(kept, "QS").fullHand.completedTricks[2]).toMatchObject({ winner: "You", penalty: 13 });

  const third = next(play(second, "3S"));
  expect(third.fullHand.legalCardIds).toHaveLength(4);
  expect(heartsMiniHandPrompt(id, third.fullHand, 3)).toBe("Choose a card.");
  const review = play(third, "2D");
  expect(heartsMiniHandComplete(review)).toBe(false);
  const done = next(review);
  expect(heartsMiniHandComplete(done)).toBe(true);
  expect(done.fullHand.completedTricks).toHaveLength(4);
  expect(play(done, done.fullHand.legalCardIds[0])).toBe(done);
});
