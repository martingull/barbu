import { heartsHandEngine } from "./handEngine";
import { transitionReviewedHand, type ReviewedHand, type ReviewedHandEvent } from "./reviewedHand";
import { createTrickMiniHandFlow } from "./trickMiniHand";

export const heartsMiniHandLength = 3;
export type HeartsMiniHandId = "first-tricks" | "use-void";
export type HeartsMiniHand = ReviewedHand & { priorTricks: number };

export function voidDiscard({ fullHand, priorTricks }: HeartsMiniHand) {
  const opening = fullHand.completedTricks[priorTricks];
  if (opening?.cards[0]?.card.suit === "C")
    return opening.cards.find(play => play.seat === "You")?.card;
}

export function createHeartsMiniHand(id: HeartsMiniHandId): HeartsMiniHand {
  // Start the void lesson after the player's only club was used on the opening trick.
  const fullHand = id === "use-void"
    ? heartsHandEngine.transition(heartsHandEngine.start({ seed: 2411 }), { type: "play-card", cardId: "8C" })
    : heartsHandEngine.start({ seed: 3633 });
  return { fullHand, priorTricks: fullHand.completedTricks.length, fullHandReviewTrickCount: 0 };
}

export const { complete: heartsMiniHandComplete, transition: transitionHeartsMiniHand } =
  createTrickMiniHandFlow(heartsMiniHandLength,
    (session: HeartsMiniHand, event: ReviewedHandEvent) => transitionReviewedHand(session, event, heartsHandEngine),
    session => session.priorTricks);
