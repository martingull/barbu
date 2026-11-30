import { advanceGinOpponent } from "./ginRummyPolicy";
import type { GinSettings } from "./ginRummyRules";
import { createGinSession, transitionGinSession, type GinAction, type GinSession } from "./ginRummySession";
import { bestMeldLayout, rummyMelds, type MeldLayout } from "./rummyMelds";
import type { Card } from "./types";

export const ginMiniHandTurns = 2;
export type GinMiniHandEvent = Extract<GinAction, { type: "draw" }> | { type: "discard"; cardId: string } | { type: "continue" };
export type GinMiniHand = {
  session: GinSession;
  turnsPlayed: number;
  startingDeadwood: number;
  review: { discard: Card; layout: MeldLayout } | null;
};

export function createGinMiniHand(settings: GinSettings): GinMiniHand {
  // Replay the opening offers and first turn to reach a position with both draw choices.
  const opening: GinAction[] = [{ type: "pass" }, { type: "draw", source: "stock" }, { type: "discard", cardId: "JD" }];
  const session = opening.reduce((session, action) => advanceGinOpponent(transitionGinSession(session, action)),
    advanceGinOpponent(createGinSession(98, settings)));
  return { session, turnsPlayed: 0, startingDeadwood: bestMeldLayout(session.hand.hands[0]).points, review: null };
}

export function ginMiniHandComplete(state: GinMiniHand): boolean {
  return state.turnsPlayed >= ginMiniHandTurns || state.session.hand.phase === "complete";
}

// The lesson asks for an available run, not the solver's choice between overlapping melds.
export function ginMiniTargetRun(cards: Card[]) {
  return rummyMelds(cards).find(meld => meld.kind === "run" && ["QS", "KS"].every(id => meld.cards.some(card => card.id === id)));
}

export function transitionGinMiniHand(state: GinMiniHand, event: GinMiniHandEvent): GinMiniHand {
  if (ginMiniHandComplete(state)) return state;
  if (event.type === "continue") {
    if (!state.review) return state;
    const session = advanceGinOpponent(state.session);
    return { ...state, session, startingDeadwood: state.review.layout.points, review: null };
  }
  if (state.review || state.session.hand.turn !== 0) return state;
  if (event.type === "draw") return { ...state, session: transitionGinSession(state.session, event) };
  const session = transitionGinSession(state.session, { type: "discard", cardId: event.cardId });
  const discard = session.hand.discards.at(-1)!;
  return { ...state, session, turnsPlayed: state.turnsPlayed + 1,
    review: { discard, layout: bestMeldLayout(session.hand.hands[0]) } };
}
