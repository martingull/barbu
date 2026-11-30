import { typescriptHandEngine } from "./handEngine";
import { transitionReviewedHand, type ReviewedHand, type ReviewedHandEvent } from "./reviewedHand";
import { createTrickMiniHandFlow } from "./trickMiniHand";
import type { FullHandState } from "./types";

const engine = typescriptHandEngine("No Last Two")!;
export const priorTricks = 10;
export const barbuMiniLength = 2;

export function createBarbuMiniHand(): ReviewedHand {
  let fullHand = engine.start({ seed: 17 });
  // Replay the opening to preserve public trick history and real opponent hands.
  for (let i = 0; i < priorTricks; i++)
    fullHand = engine.transition(fullHand, { type: "play-card", cardId: fullHand.legalCardIds[0] });
  return { fullHand, fullHandReviewTrickCount: 0 };
}

export function avoidedTwelfth(hand: FullHandState) {
  const trick = hand.completedTricks[11];
  return !!trick && trick.winner !== "You" && trick.winner !== "Unknown";
}

export const { complete: barbuMiniComplete, transition: transitionBarbuMini } =
  createTrickMiniHandFlow(barbuMiniLength, (session: ReviewedHand, event: ReviewedHandEvent) =>
    transitionReviewedHand(session, event, engine), () => priorTricks);
