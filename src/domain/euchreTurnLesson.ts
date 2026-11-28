import { createEuchreSession, transitionEuchreSession, type EuchreSession } from "./euchreSession";
import { advanceEuchreOpponents } from "./euchrePolicy";

// A scripted West order-up gives South a genuine dealer pickup and discard.
export function createEuchreTurnLesson(seed: number) {
  const calling = createEuchreSession(seed, 2);
  const ordered = transitionEuchreSession(calling, { type: "call", trump: calling.hand.upcard.suit });
  return { calling, ordered };
}

export function discardEuchreTurnLesson(ordered: EuchreSession, cardId: string) {
  if (ordered.hand.phase !== "discard" || ordered.hand.turn !== 2 || ordered.hand.dealer !== 2) {
    throw Error("The linked lesson needs South's dealer discard.");
  }
  return advanceEuchreOpponents(transitionEuchreSession(ordered, { type: "discard", cardId }));
}
