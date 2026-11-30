import { createTrickMiniHandFlow } from "./trickMiniHand";
import { createWhistSession, transitionWhistSession } from "./whistSession";

export const whistMiniHandLength = 2;

export function createWhistMiniHand() {
  // Barbu opens a plain suit. Winning in third seat lets the learner return it.
  return createWhistSession(203);
}

export const { complete: whistMiniHandComplete, transition: transitionWhistMiniHand } =
  createTrickMiniHandFlow(whistMiniHandLength, transitionWhistSession);
