import { createSpadesSession, transitionSpadesSession, type SpadesSession } from "./spadesSession";
import type { ReviewedHandEvent } from "./reviewedHand";

export const spadesMiniHandLength = 2;

export function createSpadesMiniHand(): SpadesSession {
  // In this dealt hand Barbu is winning and the learner plays last, void in diamonds.
  return transitionSpadesSession(createSpadesSession(4598), { type: "start-play" });
}

export function spadesMiniHandComplete(session: SpadesSession) {
  return session.fullHand.completedTricks.length === spadesMiniHandLength && !session.fullHandReviewTrickCount;
}

export function transitionSpadesMiniHand(session: SpadesSession, event: ReviewedHandEvent): SpadesSession {
  if (event.type === "play-card" && session.fullHand.completedTricks.length >= spadesMiniHandLength) return session;
  return transitionSpadesSession(session, event);
}
