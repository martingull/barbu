import type { Card } from "./types";
import { bestMeldLayout, deadwoodValue, rummyRank } from "./rummyMelds";
import { ginRulesFor, type GinSettings } from "./ginRummyRules";
import { otherGinPlayer, transitionGinSession, type GinAction, type GinSession } from "./ginRummySession";
import { defaultOpponentProfile, normalizeOpponentProfile, type OpponentProfile } from "./opponentProfiles";

export type GinObservation = { hand: Card[]; upcard: Card | undefined; opponentKnown: Card[]; blockedDiscard: string;
  phase: "offer" | "draw" | "discard"; forcedStock: boolean };
type GinOpponentPosition = GinObservation & {
  stockCount: number; ownScore: number; opponentScore: number; settings: GinSettings };
const connections = (hand: Card[]) => hand.reduce((sum, card, index) => sum + hand.slice(index + 1).filter(other =>
  other.rank === card.rank || other.suit === card.suit && Math.abs(rummyRank(other) - rummyRank(card)) <= 2).length, 0);

export function ginDiscardChoices(hand: Card[], blocked = "", opponentKnown: Card[] = []) {
  return hand.filter(card => card.id !== blocked).map(card => {
    const remaining = hand.filter(c => c.id !== card.id), layout = bestMeldLayout(remaining);
    const danger = opponentKnown.filter(c => c.rank === card.rank || c.suit === card.suit && Math.abs(rummyRank(c) - rummyRank(card)) <= 2).length;
    return { card, layout, value: layout.points * 100 - connections(remaining) * 3 + danger * 12 - deadwoodValue(card) };
  }).sort((a, b) => a.value - b.value || a.card.id.localeCompare(b.card.id));
}
function knockThreshold(position: GinOpponentPosition): number {
  const rules = ginRulesFor(position.settings);
  // A high knock is more exposed after both hands have had time to improve.
  const expensive = rules.undercutBonus > 10;
  const caution = !expensive || position.stockCount >= 22 ? 0 : position.stockCount >= 18 ? 2 : position.stockCount >= 10 ? 4 : 7;
  const matchAdjustment = position.opponentScore + rules.undercutBonus >= rules.target ? -2
    : position.ownScore >= rules.target - rules.knockLimit ? 1 : 0;
  return Math.min(rules.knockLimit, rules.knockLimit - caution + matchAdjustment);
}

function basicDiscard(hand: Card[], blocked: string, profile: "jack" | "dame") {
  const choices = ginDiscardChoices(hand, blocked, []);
  if (profile === "dame") return choices.sort((a, b) => a.layout.points - b.layout.points || deadwoodValue(b.card) - deadwoodValue(a.card) || a.card.id.localeCompare(b.card.id))[0];
  const deadwood = new Set(bestMeldLayout(hand).deadwood.map(card => card.id));
  return choices.sort((a, b) => Number(deadwood.has(b.card.id)) - Number(deadwood.has(a.card.id))
    || deadwoodValue(b.card) - deadwoodValue(a.card) || a.card.id.localeCompare(b.card.id))[0];
}

function basicGinAction(position: GinOpponentPosition, profile: "jack" | "dame"): GinAction {
  if (position.phase === "discard") {
    const best = basicDiscard(position.hand, position.blockedDiscard, profile);
    return { type: "discard", cardId: best.card.id, knock: best.layout.points <= ginRulesFor(position.settings).knockLimit };
  }
  if (position.upcard && !position.forcedStock) {
    const next = basicDiscard([...position.hand, position.upcard], position.upcard.id, profile);
    const current = bestMeldLayout(position.hand);
    if (next.layout.points < current.points && (profile === "dame" || next.layout.melds.length > current.melds.length)) return { type: "draw", source: "discard" };
  }
  return position.phase === "offer" ? { type: "pass" } : { type: "draw", source: "stock" };
}

export function chooseGinAction(position: GinOpponentPosition, profile: OpponentProfile = defaultOpponentProfile): GinAction {
  if (profile !== "barbu") return basicGinAction(position, profile);
  if (position.phase === "discard") {
    const best = ginDiscardChoices(position.hand, position.blockedDiscard, position.opponentKnown)[0];
    return { type: "discard", cardId: best.card.id, knock: best.layout.points <= knockThreshold(position) };
  }
  if (position.upcard && !position.forcedStock) {
    const next = ginDiscardChoices([...position.hand, position.upcard], position.upcard.id)[0];
    if (next.layout.points < bestMeldLayout(position.hand).points) return { type: "draw", source: "discard" };
  }
  return position.phase === "offer" ? { type: "pass" } : { type: "draw", source: "stock" };
}
export function ginObservation(session: GinSession): GinOpponentPosition {
  const hand = session.hand;
  if (hand.phase === "complete") throw Error("This hand is complete.");
  return { hand: hand.hands[hand.turn], upcard: hand.discards.at(-1), opponentKnown: hand.known[otherGinPlayer(hand.turn)],
    blockedDiscard: hand.blockedDiscard, phase: hand.phase, forcedStock: hand.forcedStock,
    stockCount: hand.stock.length, ownScore: session.scores[hand.turn], opponentScore: session.scores[otherGinPlayer(hand.turn)], settings: session.settings };
}
export function advanceGinOpponent(session: GinSession): GinSession {
  let next = session;
  // An opponent turn is at most one opening decision, one draw and one discard.
  for (let count = 0; count < 3 && next.hand.turn === 1 && next.hand.phase !== "complete"; count++) {
    next = transitionGinSession(next, chooseGinAction(ginObservation(next), normalizeOpponentProfile(next.opponentProfile)));
  }
  return next;
}
