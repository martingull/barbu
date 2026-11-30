import { createTrickMiniHandFlow } from "./trickMiniHand";
import { createWhistSession, transitionWhistSession } from "./whistSession";
import type { CompletedHandTrick } from "./types";

export const whistMiniHandLength = 2;

export function whistReturnGoalMet(tricks: readonly CompletedHandTrick[]) {
  const [opening, next] = tricks;
  const returnLead = next?.cards[0];
  return opening?.winner === "You" && returnLead?.seat === "You"
    && returnLead.card.suit === opening.cards[0]?.card.suit;
}

export function createWhistMiniHand() {
  // Barbu opens a plain suit. Winning in third seat lets the learner return it.
  return createWhistSession(203);
}

export const { complete: whistMiniHandComplete, transition: transitionWhistMiniHand } =
  createTrickMiniHandFlow(whistMiniHandLength, transitionWhistSession);
