import { createSpadesSession, transitionSpadesSession, type SpadesSession } from "./spadesSession";
import { createTrickMiniHandFlow } from "./trickMiniHand";

export const spadesMiniHandLength = 2;

export function createSpadesMiniHand(): SpadesSession {
  // In this dealt hand Barbu is winning and the learner plays last, void in diamonds.
  return transitionSpadesSession(createSpadesSession(4598), { type: "start-play" });
}

export const { complete: spadesMiniHandComplete, transition: transitionSpadesMiniHand } =
  createTrickMiniHandFlow(spadesMiniHandLength, transitionSpadesSession);
