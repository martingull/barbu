import { advanceEuchreOpponents } from "./euchrePolicy";
import { euchreEffectiveSuit } from "./euchreRules";
import { createEuchreSession, transitionEuchreSession, type EuchreHand, type EuchreSession } from "./euchreSession";
import type { ReviewedHandEvent } from "./reviewedHand";

export const euchreMiniLength = 2;

export function createEuchreMiniHand() {
  // East deals; South orders up hearts. East keeps one trump and no clubs.
  return advanceEuchreOpponents(transitionEuchreSession(createEuchreSession(713, 1), { type: "call", trump: "H" }));
}

export function transitionEuchreMiniHand(session: EuchreSession, event: ReviewedHandEvent) {
  if (session.hand.completedTricks.length >= euchreMiniLength) return session;
  return advanceEuchreOpponents(transitionEuchreSession(session, event));
}

export function euchreDrawGoalMet(hand: EuchreHand) {
  const [first, second] = hand.completedTricks;
  const trump = hand.contract?.trump;
  return !!trump && first?.winner === 2 && euchreEffectiveSuit(first.cards[0].card, trump) === trump
    && second?.winner === 2 && second.cards[0].card.id === "AC";
}
