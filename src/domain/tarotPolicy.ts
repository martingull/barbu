import { isTarotOudler, tarotSuitRanks, type TarotCard } from "./tarotDeck";
import { tarotBids, tarotLegalCalls, tarotDogDiscardCandidates, tarotCardHalfPoints, tarotHandfulOptions } from "./tarotContracts";
import { tarotPlayOptions, tarotTrickWinner } from "./tarotRules";
import { tarotSide, tarotDealTrickWinner } from "./tarotScoring";
import { tarotPosition, tarotPendingHandful, transitionTarotSession, type TarotCall, type TarotPosition, type TarotSession, type TarotAction } from "./tarotSession";
import type { Suit } from "./types";

const suits: Suit[] = ["S", "H", "D", "C"];
const rank = (card: TarotCard) => card.kind === "trump" ? card.rank : card.kind === "suited" ? tarotSuitRanks.indexOf(card.rank) + 1 : 0;
const cost = (card: TarotCard) => rank(card) + tarotCardHalfPoints(card) * 2 + (isTarotOudler(card) ? 50 : 0);

export function tarotBidSuggestion(position: TarotPosition): TarotCall {
  const { hand } = position;
  const trumps = hand.filter(card => card.kind === "trump");
  const bouts = hand.filter(isTarotOudler).length;
  const kings = hand.filter(card => card.kind === "suited" && card.rank === "K").length;
  const queens = hand.filter(card => card.kind === "suited" && card.rank === "Q").length;
  const shorts = suits.filter(suit => hand.filter(card => card.kind === "suited" && card.suit === suit).length <= 1).length;
  const high = trumps.filter(card => card.rank >= 16).length;
  const strength = trumps.length * 2 + bouts * 3.5 + kings * 2 + queens * 0.6 + high * 1.1 + shorts * 0.6;
  const level = bouts >= 2 && trumps.length >= 9 && strength >= 43 ? 3
    : bouts >= 2 && trumps.length >= 8 && strength >= 36 ? 2
      : bouts >= 1 && trumps.length >= 6 && strength >= 28 ? 1
        : (bouts >= 1 && trumps.length >= 5 && strength >= 22) || (trumps.length >= 9 && kings >= 2) ? 0 : -1;
  const call = level === -1 ? "Pass" : tarotBids[level];
  return tarotLegalCalls(position.contract?.bid).some(legal => legal === call) ? call : "Pass";
}

export function tarotDiscardSuggestion(hand: readonly TarotCard[]) {
  const candidates = tarotDogDiscardCandidates(hand);
  const suitWeight = (card: TarotCard) => {
    if (card.kind !== "suited") return 100 + rank(card);
    const same = hand.filter(c => c.kind === "suited" && c.suit === card.suit);
    // Keep long suits and cards that can follow underneath kings; create short suits.
    return same.length * 3 + (same.some(c => c.kind === "suited" && c.rank === "K") ? 12 : 0) - tarotCardHalfPoints(card);
  };
  return [...candidates].sort((a, b) => suitWeight(a) - suitWeight(b) || a.id.localeCompare(b.id)).slice(0, 6).map(card => card.id);
}

export function chooseTarotCard(position: TarotPosition): TarotCard {
  const { hand, viewer, contract, currentTrick, completedTricks } = position;
  if (!contract) throw Error("No Tarot contract.");
  const legalIds = tarotPlayOptions(hand, currentTrick).legalCardIds;
  const legal = hand.filter(card => legalIds.includes(card.id));
  if (!legal.length) throw Error("No legal Tarot card.");
  if (legal.length === 1) return legal[0];
  const ourSide = tarotSide(viewer, contract.taker);
  const regular = legal.filter(card => card.kind !== "excuse");
  const excuse = legal.find(card => card.kind === "excuse");
  const lowest = [...regular].sort((a, b) => cost(a) - cost(b))[0];
  if (!lowest) return excuse!;
  const gone = new Set<string>([...completedTricks.flatMap(trick => trick.cards.map(play => play.card.id)), ...position.revealedDiscard.map(card => card.id)]);
  const trumpMaster = (card: TarotCard) => card.kind === "trump" && Array.from({ length: 21 - card.rank }, (_, i) => "T" + (card.rank + i + 1))
    .every(id => gone.has(id) || hand.some(c => c.id === id));
  const lead = currentTrick.find(play => play.card.kind !== "excuse")?.card;
  const winner = tarotTrickWinner(currentTrick);
  const partnerAhead = winner && tarotSide(winner.seat, contract.taker) === ourSide;
  const lastToPlay = currentTrick.length === 3;
  const trickPoints = currentTrick.reduce((sum, play) => sum + tarotCardHalfPoints(play.card), 0);
  const wouldWin = (card: TarotCard) => tarotDealTrickWinner([...currentTrick, { seat: viewer, card }], completedTricks, contract.taker)?.seat === viewer;
  const winners = regular.filter(wouldWin).sort((a, b) => cost(a) - cost(b));
  const sweep = completedTricks.every(trick => tarotSide(trick.winner, contract.taker) === ourSide);

  if (excuse && completedTricks.length >= 15 && completedTricks.length < 17 && !(sweep && ourSide === "taker")) return excuse;
  if (excuse && lead && !partnerAhead && !winners.length && (lowest.id === "T1" || tarotCardHalfPoints(lowest) >= 5)) return excuse;
  if (excuse && partnerAhead && lowest.kind === "trump" && cost(lowest) >= 18 && !lastToPlay) return excuse;
  if (!lead) {
    const trumps = regular.filter(card => card.kind === "trump" && card.id !== "T1");
    const kings = regular.filter(card => card.kind === "suited" && card.rank === "K");
    if (ourSide === "taker" && trumps.length >= 4 && trumps.some(trumpMaster)) {
      return trumps.filter(trumpMaster).sort((a, b) => rank(b) - rank(a))[0];
    }
    if (kings.length) return [...kings].sort((a, b) =>
      hand.filter(c => c.kind === "suited" && c.suit === (a.kind === "suited" ? a.suit : "")).length
      - hand.filter(c => c.kind === "suited" && c.suit === (b.kind === "suited" ? b.suit : "")).length)[0];
    const suited = regular.filter(card => card.kind === "suited");
    if (suited.length) return [...suited].sort((a, b) => {
      const length = (card: TarotCard) => card.kind === "suited" ? hand.filter(c => c.kind === "suited" && c.suit === card.suit).length : 0;
      return length(b) - length(a) || cost(a) - cost(b);
    })[0];
    return trumps.length ? trumps.sort((a, b) => rank(a) - rank(b))[0] : lowest;
  }
  if (partnerAhead) {
    if (lastToPlay || (winner && trumpMaster(winner.card))) {
      // When partner is secure, feed points without spending a master trump.
      const gifts = regular.filter(card => !wouldWin(card));
      if (gifts.length) return [...gifts].sort((a, b) => tarotCardHalfPoints(b) - tarotCardHalfPoints(a) || cost(a) - cost(b))[0];
    }
    return lowest;
  }
  if (winners.length) {
    if (lastToPlay) return winners[0];
    const masters = winners.filter(trumpMaster);
    if (trickPoints >= 8 && masters.length) return masters[0];
    const nonPetit = winners.filter(card => card.id !== "T1");
    return nonPetit[0] ?? (excuse || lowest);
  }
  return lowest;
}

export function advanceTarotOpponents(session: TarotSession): TarotSession {
  for (let count = 0; count < 24; count++) {
    const hand = session.hand;
    // The exposed chien is a public event; let the player see it before pickup.
    if (hand.phase === "dog-reveal" || hand.turn === "You" || !["auction", "discard", "slam", "playing"].includes(hand.phase)) return session;
    const position = tarotPosition(hand, hand.turn);
    let action: TarotAction;
    if (hand.phase === "auction") action = { type: "call", call: tarotBidSuggestion(position) };
    else if (hand.phase === "discard") action = { type: "discard", cardIds: tarotDiscardSuggestion(position.hand) };
    else if (hand.phase === "slam") action = { type: "slam", announce: false };
    else if (tarotPendingHandful(hand)) {
      const size = tarotHandfulOptions(position.hand).at(-1)!;
      action = { type: "handful", size: position.contract?.taker === position.viewer && size === 10 ? 0 : size };
    } else action = { type: "play-card", cardId: chooseTarotCard(position).id };
    session = transitionTarotSession(session, action);
  }
  throw Error("Tarot opponents did not reach a decision boundary.");
}
