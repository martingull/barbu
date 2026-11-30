import { createSpadesSession, transitionSpadesSession, type SpadesSession } from "./spadesSession";
import { createTrickMiniHandFlow } from "./trickMiniHand";
import type { CompletedHandTrick } from "./types";

export const spadesMiniHandLength = 2;

export function savedTrumpGoalMet([opening, next]: readonly CompletedHandTrick[]) {
  return opening?.winner === "Tutor" && next?.winner === "You"
    && next.cards.some(play => play.seat === "You" && play.card.suit === "S");
}

export function createSpadesMiniHand(): SpadesSession {
  // In this dealt hand Barbu is winning and the learner plays last, void in diamonds.
  return transitionSpadesSession(createSpadesSession(4598), { type: "start-play" });
}

export const { complete: spadesMiniHandComplete, transition: transitionSpadesMiniHand } =
  createTrickMiniHandFlow(spadesMiniHandLength, transitionSpadesSession);
