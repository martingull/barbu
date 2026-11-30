import { heartsHandEngine } from "./handEngine";
import { transitionReviewedHand, type ReviewedHand, type ReviewedHandEvent } from "./reviewedHand";

export const heartsMiniHandLength = 3;
export type HeartsMiniHandId = "first-tricks" | "use-void";
export type HeartsMiniHand = ReviewedHand & { priorTricks: number };

export function createHeartsMiniHand(id: HeartsMiniHandId): HeartsMiniHand {
  // Start the void lesson after the player's only club was used on the opening trick.
  const fullHand = id === "use-void"
    ? heartsHandEngine.transition(heartsHandEngine.start({ seed: 2411 }), { type: "play-card", cardId: "8C" })
    : heartsHandEngine.start({ seed: 3633 });
  return { fullHand, priorTricks: fullHand.completedTricks.length, fullHandReviewTrickCount: 0 };
}

export function heartsMiniHandComplete(session: HeartsMiniHand) {
  return session.fullHand.completedTricks.length - session.priorTricks === heartsMiniHandLength && !session.fullHandReviewTrickCount;
}

export function transitionHeartsMiniHand(session: HeartsMiniHand, event: ReviewedHandEvent): HeartsMiniHand {
  if (event.type === "play-card" && session.fullHand.completedTricks.length - session.priorTricks >= heartsMiniHandLength) return session;
  return transitionReviewedHand(session, event, heartsHandEngine);
}
