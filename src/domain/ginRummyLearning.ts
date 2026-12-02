import type { Card } from "./types";
import { standardDeck } from "./deck";
import { bestMeldLayout, rummyRank } from "./rummyMelds";
import { advanceGinOpponent, ginDiscardChoices, ginObservation, type GinObservation } from "./ginRummyPolicy";
import { createGinSession, replayGinHand, transitionGinSession, type GinAction, type GinSession } from "./ginRummySession";
import { defaultGinSettings, ginRulesFor, ginStockExhausted, type GinSettings } from "./ginRummyRules";

type PlayerAction = Exclude<GinAction, { type: "next" }>;

const relatedCards = (card: Card, cards: Card[]) => cards.filter(other => other.id !== card.id && (other.rank === card.rank
  || other.suit === card.suit && Math.abs(rummyRank(other) - rummyRank(card)) <= 2));

export function ginLearningDraw(position: GinObservation) {
  if ((position.phase !== "offer" && position.phase !== "draw") || !position.upcard || position.forcedStock) return undefined;
  const best = ginDiscardChoices([...position.hand, position.upcard], position.upcard.id)[0];
  return { upcard: position.upcard, points: best.layout.points,
    formsMeld: best.layout.melds.some(meld => meld.cards.some(card => card.id === position.upcard!.id)) };
}

export function ginLearningDiscard(position: GinObservation, cardId: string) {
  if (position.phase !== "discard") return null;
  const choices = ginDiscardChoices(position.hand, position.blockedDiscard, position.opponentKnown);
  const selected = choices.find(choice => choice.card.id === cardId);
  if (!selected) return null;
  const card = selected.card;
  const current = bestMeldLayout(position.hand);
  const alternative = choices.reduce((best, choice) => choice.layout.points < best.layout.points ? choice : best, selected);
  const opponentConnections = relatedCards(card, position.opponentKnown);
  const safer = opponentConnections.length ? choices.find(choice => choice.layout.points === selected.layout.points
    && relatedCards(choice.card, position.opponentKnown).length < opponentConnections.length) : undefined;
  const keptMelds = current.melds.filter(meld => selected.layout.melds.some(kept => meld.cards.every(card => kept.cards.some(item => item.id === card.id))));
  return { card, points: selected.layout.points,
    meld: current.melds.find(meld => meld.cards.some(item => item.id === card.id)),
    keptMelds, connections: relatedCards(card, position.hand), opponentConnections,
    alternative: alternative.layout.points < selected.layout.points ? { card: alternative.card, points: alternative.layout.points } : undefined,
    saferAlternative: safer ? { card: safer.card, connections: relatedCards(safer.card, position.opponentKnown) } : undefined };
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
  stockCount: number; scores: [number, number]; settings: GinSettings;
  draw?: ReturnType<typeof ginLearningDraw>;
  discard?: ReturnType<typeof ginLearningDiscard>;
};
export type GinGuidedSession = { session: GinSession; review: GinGuidedMoment | null; moments: GinGuidedMoment[] };

export function createGinGuidedSession(seed: number, settings: GinSettings = defaultGinSettings): GinGuidedSession {
  return { session: advanceGinOpponent(createGinSession(seed, settings)), review: null, moments: [] };
}

// Both guided and independent review capture only information available to the player at the decision.
export function captureGinMoment(position: ReturnType<typeof ginObservation>, action: PlayerAction, after: Card[]): GinGuidedMoment {
  return {
    action,
    card: action.type === "discard" ? position.hand.find(card => card.id === action.cardId)
      : action.type === "draw" ? after.find(card => !position.hand.some(previous => previous.id === card.id)) : position.upcard,
    before: bestMeldLayout(position.hand).points, after: bestMeldLayout(after).points,
    stockCount: position.stockCount, scores: [position.ownScore, position.opponentScore], settings: position.settings,
    draw: ginLearningDraw(position),
    discard: action.type === "discard" ? ginLearningDiscard(position, action.cardId) : undefined
  };
}

export function ginIndependentMoments(session: GinSession): GinGuidedMoment[] {
  if (session.hand.phase !== "complete") return [];
  let replay = replayGinHand(session);
  const moments: GinGuidedMoment[] = [];
  for (const action of session.events.slice(replay.events.length)) {
    if (action.type === "next") throw Error("Unexpected next hand in Gin review.");
    const played = transitionGinSession(replay, action);
    if (replay.hand.turn === 0) moments.push(captureGinMoment(ginObservation(replay), action, played.hand.hands[0]));
    replay = played;
  }
  return moments;
}

export function transitionGinGuidedSession(state: GinGuidedSession, event: GinGuidedEvent): GinGuidedSession {
  if (event.type === "continue") return state.review ? { ...state, review: null } : state;
  if (state.review || state.session.hand.phase === "complete") return state;
  if (state.session.hand.turn !== 0) throw Error("Wait for your turn.");
  const played = transitionGinSession(state.session, event);
  const moment = captureGinMoment(ginObservation(state.session), event, played.hand.hands[0]);
  const session = advanceGinOpponent(played);
  return { session, review: session.hand.phase === "complete" ? null : moment, moments: [...state.moments, moment] };
}

export function replayGinGuidedSession(state: GinGuidedSession) {
  return createGinGuidedSession(state.session.initialSeed, state.session.settings);
}

export type GinReviewFocus = "finish" | "stock" | "defence" | "deadwood" | "draw-opportunity" | "preserved-meld" | "useful-draw" | "match-pressure" | "turn";

export function ginUndercutThreat(moment: GinGuidedMoment) {
  const rules = ginRulesFor(moment.settings);
  return moment.action.type === "discard" && moment.after > 0 && moment.after <= rules.knockLimit
    && moment.scores[1] + rules.undercutBonus >= rules.target;
}

export function ginReviewFocus(moment: GinGuidedMoment): GinReviewFocus {
  if (moment.action.type === "discard") {
    if (moment.action.knock) return "finish";
    if (ginStockExhausted(moment.stockCount)) return "stock";
    if (ginUndercutThreat(moment)) return "match-pressure";
    if (moment.discard?.saferAlternative) return "defence";
    if (moment.discard?.alternative) return "deadwood";
    if (moment.discard?.keptMelds.length) return "preserved-meld";
  } else if (moment.draw && moment.draw.points < moment.before) {
    return moment.action.type === "draw" && moment.action.source === "discard" ? "useful-draw" : "draw-opportunity";
  }
  return "turn";
}

export function ginGuidedRecap(moments: GinGuidedMoment[]) {
  const entries = moments.map((moment, index) => ({ moment, decision: index + 1, focus: ginReviewFocus(moment) }));
  const last = entries.at(-1);
  if (!last) return [];
  const opportunity = entries.find(entry => entry.focus === "defence")
    ?? entries.filter(entry => entry.focus === "deadwood").sort((a, b) =>
      (b.moment.after - b.moment.discard!.alternative!.points) - (a.moment.after - a.moment.discard!.alternative!.points))[0]
    ?? entries.find(entry => entry.focus === "draw-opportunity");
  const strength = entries.find(entry => entry.focus === "match-pressure") ?? entries.find(entry => entry.focus === "preserved-meld")
    ?? entries.find(entry => entry.focus === "useful-draw");
  const selected = new Set([last, opportunity, strength].filter(Boolean));
  for (const entry of entries) {
    if (selected.size >= 3) break;
    selected.add(entry);
  }
  return entries.filter(entry => selected.has(entry));
}

export function ginLearningRecommendation(state: GinGuidedSession) {
  const result = state.session.hand.result;
  if (result?.kind === "draw") return "late-stock";
  if (state.moments.some(ginUndercutThreat)) return "match-pressure";
  if (result?.kind === "undercut" && result.knocker === 0) return "settlement";
  if (state.moments.some(moment => ginReviewFocus(moment) === "defence")) return "defence";
  if (state.moments.some(moment => ginReviewFocus(moment) === "deadwood")) return "turn";
  if (state.moments.some(moment => ginReviewFocus(moment) === "draw-opportunity")) return "draw";
  if (result?.kind === "gin" && result.knocker === 0) return "gin";
  if (result?.knocker === 0) return "knock-timing";
  if (state.moments.some(moment => ginReviewFocus(moment) === "preserved-meld")) return "melds";
  return "draw";
}
