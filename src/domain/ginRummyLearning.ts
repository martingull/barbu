import type { Card } from "./types";
import { standardDeck } from "./deck";
import { bestMeldLayout, rummyRank } from "./rummyMelds";
import { advanceGinOpponent, ginDiscardChoices, ginObservation, type GinObservation } from "./ginRummyPolicy";
import { createGinSession, transitionGinSession, type GinAction, type GinSession } from "./ginRummySession";
import { defaultGinSettings, type GinSettings } from "./ginRummyRules";

type PlayerAction = Exclude<GinAction, { type: "next" }>;

export function ginLearningDiscard(position: GinObservation, cardId: string) {
  if (position.phase !== "discard") return null;
  const choices = ginDiscardChoices(position.hand, position.blockedDiscard, position.opponentKnown);
  const selected = choices.find(choice => choice.card.id === cardId);
  if (!selected) return null;
  const card = selected.card;
  const related = (other: Card) => other.id !== card.id && (other.rank === card.rank
    || other.suit === card.suit && Math.abs(rummyRank(other) - rummyRank(card)) <= 2);
  const current = bestMeldLayout(position.hand);
  const alternative = choices.reduce((best, choice) => choice.layout.points < best.layout.points ? choice : best, selected);
  return { card, points: selected.layout.points,
    meld: current.melds.find(meld => meld.cards.some(item => item.id === card.id)),
    connections: position.hand.filter(related), opponentConnections: position.opponentKnown.filter(related),
    alternative: alternative.layout.points < selected.layout.points ? { card: alternative.card, points: alternative.layout.points } : undefined };
}

export function createGinLearningTurn(cards: Card[], upcard: Card, stockCard: Card): GinSession {
  const deck = standardDeck(), visible = [...cards, upcard, stockCard];
  if (cards.length !== 10 || new Set(visible.map(card => card.id)).size !== 12 ||
    visible.some(card => !deck.some(item => item.id === card.id && item.rank === card.rank && item.suit === card.suit))) {
    throw Error("A Gin turn needs ten cards and two distinct draw cards.");
  }
  const remaining = deck.filter(card => !visible.some(item => item.id === card.id));
  const session = createGinSession(1);
  return { ...session, hand: { ...session.hand, phase: "draw", turn: 0,
    hands: [[...cards], remaining.slice(0, 10)], stock: [stockCard, ...remaining.slice(10)], discards: [upcard] } };
}

export type GinGuidedEvent = PlayerAction | { type: "continue" };
export type GinGuidedMoment = {
  action: PlayerAction; card?: Card; before: number; after: number;
  discard?: ReturnType<typeof ginLearningDiscard>;
};
export type GinGuidedSession = { session: GinSession; review: GinGuidedMoment | null; moments: GinGuidedMoment[] };

export function createGinGuidedSession(seed: number, settings: GinSettings = defaultGinSettings): GinGuidedSession {
  return { session: advanceGinOpponent(createGinSession(seed, settings)), review: null, moments: [] };
}

export function transitionGinGuidedSession(state: GinGuidedSession, event: GinGuidedEvent): GinGuidedSession {
  if (event.type === "continue") return state.review ? { ...state, review: null } : state;
  if (state.review || state.session.hand.phase === "complete") return state;
  if (state.session.hand.turn !== 0) throw Error("Wait for your turn.");
  const before = state.session.hand.hands[0];
  const discard = event.type === "discard" ? ginLearningDiscard(ginObservation(state.session), event.cardId) : undefined;
  const played = transitionGinSession(state.session, event);
  const after = played.hand.hands[0];
  const moment: GinGuidedMoment = {
    action: event,
    card: event.type === "discard" ? before.find(card => card.id === event.cardId)
      : event.type === "draw" ? after.find(card => !before.some(previous => previous.id === card.id)) : state.session.hand.discards.at(-1),
    before: bestMeldLayout(before).points, after: bestMeldLayout(after).points, discard
  };
  const session = advanceGinOpponent(played);
  return { session, review: session.hand.phase === "complete" ? null : moment, moments: [...state.moments, moment] };
}

export function replayGinGuidedSession(state: GinGuidedSession) {
  return createGinGuidedSession(state.session.initialSeed, state.session.settings);
}

export function ginGuidedRecap(moments: GinGuidedMoment[]) {
  if (!moments.length) return [];
  // Opening choice, largest discard improvement, and last choice, in play order.
  const discards = moments.filter(moment => moment.action.type === "discard");
  const improvement = discards.reduce<GinGuidedMoment | undefined>((best, moment) =>
    !best || moment.before - moment.after > best.before - best.after ? moment : best, undefined);
  const selected = new Set([moments[0], improvement, moments.at(-1)]);
  return moments.flatMap((moment, index) => selected.has(moment) ? [{ moment, decision: index + 1 }] : []);
}

export function ginLearningRecommendation(state: GinGuidedSession) {
  const result = state.session.hand.result;
  if (result?.kind === "undercut" && result.knocker === 0) return "settlement";
  if (result?.kind === "gin" && result.knocker === 0) return "gin";
  if (result?.knocker === 0) return "knock";
  if (state.moments.some(moment => moment.discard?.meld)) return "melds";
  if (state.moments.some(moment => moment.discard?.alternative)) return "turn";
  return "draw";
}
