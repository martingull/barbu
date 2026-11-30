import { advanceBeloteOpponents } from "./belotePolicy";
import { createBeloteSession, transitionBeloteSession, type BeloteHand, type BeloteSession } from "./beloteSession";
import type { ReviewedHandEvent } from "./reviewedHand";

export function createBeloteMiniHand() {
  // South deals and plays last on North's ace. North next leads clubs into West's trump.
  return advanceBeloteOpponents(createBeloteSession(11534, 2));
}

export function transitionBeloteMiniHand(session: BeloteSession, event: ReviewedHandEvent) {
  if (session.hand.completedTricks.length >= 2) return session;
  return advanceBeloteOpponents(transitionBeloteSession(session, event));
}

export function beloteTensGoalMet(hand: BeloteHand) {
  const [first, second] = hand.completedTricks;
  return first?.winner === 0 && first.cards.some(p => p.seat === 2 && p.card.id === "10S")
    && second?.winner === 3 && second.cards.some(p => p.seat === 2 && p.card.id === "8C");
}
