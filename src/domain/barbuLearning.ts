import { typescriptHandEngine } from "./handEngine";
import { dominoHandEngine } from "./dominoHand";
import { transitionReviewedHand, type ReviewedHand } from "./reviewedHand";
import { barbuTrickPoints, isBarbuTrickContract } from "./barbuRules";
import { trickLearningSelection } from "./trickTakingLearning";
import { dominoSuits } from "./dominoDeal";
import { isLegalDominoPlacement } from "./dominoRules";
import type { Card, DominoHandState, FullHandContract, FullHandState } from "./types";

export type DominoLearningMove = { card?: Card; openedCards: Card[]; remaining: number };
export type BarbuLearningHand = { kind: "trick"; reviewed: ReviewedHand }
  | { kind: "domino"; hand: DominoHandState; moves: DominoLearningMove[] };
export type BarbuLearningEvent = { type: "play-card"; cardId: string } | { type: "pass" } | { type: "next-trick" };

export function createBarbuLearningHand(contract: FullHandContract, seed: number): BarbuLearningHand {
  if (contract === "Domino") return { kind: "domino", hand: dominoHandEngine.start({ seed }), moves: [] };
  if (!isBarbuTrickContract(contract)) throw Error("Choose a Barbu contract.");
  return { kind: "trick", reviewed: { fullHand: typescriptHandEngine(contract)!.start({ seed }), fullHandReviewTrickCount: 0 } };
}

export function transitionBarbuLearningHand(state: BarbuLearningHand, event: BarbuLearningEvent): BarbuLearningHand {
  if (state.kind === "domino") {
    if (event.type === "next-trick") return state;
    const hand = dominoHandEngine.transition(state.hand, event);
    if (hand === state.hand) return state;
    const selection = event.type === "play-card" ? dominoLearningSelection(dominoLearningPosition(state.hand), event.cardId) : null;
    return { kind: "domino", hand, moves: [...state.moves, { card: selection?.card,
      openedCards: selection?.newlyLegalCards ?? [], remaining: hand.playerHand.length }] };
  }
  if (event.type === "pass") throw Error("Follow suit or discard; trick-taking contracts do not allow passing.");
  return { kind: "trick", reviewed: transitionReviewedHand(state.reviewed, event, typescriptHandEngine(state.reviewed.fullHand.contract)!) };
}

// Only player-visible information reaches the coach, never the seed or opponents' hands.
export function barbuLearningPosition(hand: FullHandState) {
  return { contract: hand.contract, playerHand: hand.playerHand, currentTrick: hand.currentTrick,
    legalCardIds: hand.legalCardIds, completedTricks: hand.completedTricks, trickNumber: hand.trickNumber };
}
export type BarbuLearningPosition = ReturnType<typeof barbuLearningPosition>;

export function barbuLearningSelection(position: BarbuLearningPosition, selectedId: string) {
  if (!isBarbuTrickContract(position.contract)) return null;
  const selection = trickLearningSelection(position, selectedId, position.contract === "Hearts Trumps" ? "H" : null);
  if (!selection) return null;
  return { ...selection, reward: position.contract === "Hearts Trumps",
    points: barbuTrickPoints(position.contract, [...position.currentTrick, { seat: "You", card: selection.card }], position.trickNumber) };
}

export function dominoLearningPosition(hand: DominoHandState) {
  return { layout: hand.layout, playerHand: hand.playerHand, legalCardIds: hand.legalCardIds,
    startRank: hand.startRank, outOrder: hand.outOrder };
}

export function dominoLearningSelection(position: ReturnType<typeof dominoLearningPosition>, selectedId: string) {
  const card = position.playerHand.find(card => card.id === selectedId);
  if (!card || !position.legalCardIds.includes(card.id)) return null;
  const lane = position.layout[dominoSuits.indexOf(card.suit)];
  if (!isLegalDominoPlacement(lane, card, position.startRank)) return null;
  return { card, opensSuit: lane.length === 0, finishes: position.playerHand.length === 1,
    newlyLegalCards: position.playerHand.filter(held => held.id !== card.id && held.suit === card.suit
      && !isLegalDominoPlacement(lane, held, position.startRank)
      && isLegalDominoPlacement([...lane, card], held, position.startRank)) };
}

export function dominoLearningRecap(moves: readonly DominoLearningMove[]) {
  const opened = moves.findIndex(move => move.openedCards.length > 0);
  const lastPlacement = moves.map(move => Boolean(move.card)).lastIndexOf(true);
  return [...new Set([0, opened, lastPlacement].filter(index => index >= 0 && index < moves.length))]
    .map(index => ({ number: index + 1, move: moves[index] }));
}

export function barbuLearningRecap(hand: BarbuLearningPosition) {
  const tricks = hand.completedTricks;
  const important = hand.contract === "No Last Two" ? 11
    : tricks.findIndex(trick => trick.penalty > 0 && trick.winner === "You");
  return [...new Set([0, important, tricks.length - 1].filter(index => index >= 0 && index < tricks.length))]
    .map(index => ({ number: index + 1, trick: tricks[index] }));
}
