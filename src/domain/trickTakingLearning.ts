import type { Card, Seat, Suit, TableCard } from "./types";
import { trickWinner } from "./trickTakingRules";

type LearningPosition = { playerHand: readonly Card[]; legalCardIds: readonly string[]; currentTrick: readonly TableCard[] };

// Evaluate only the proposed card and exposed trick, never concealed hands.
export function trickLearningSelection(position: LearningPosition, selectedId: string, trump: Suit | null = null, seat: Seat = "You") {
  const card = position.playerHand.find(card => card.id === selectedId);
  if (!card || !position.legalCardIds.includes(card.id)) return null;
  const cards = [...position.currentTrick, { seat, card }];
  const winner = trickWinner(cards, trump)!;
  return { card, lead: cards[0], winner, previousWinner: trickWinner([...position.currentTrick], trump),
    playerLed: !position.currentTrick.length, followedSuit: card.suit === cards[0].card.suit,
    last: cards.length === 4, trumped: winner.card.suit === trump };
}

// Recover only the player's decision-time cards and public trick prefix.
export function completedOwnTrickPositions<S>(
  tricks: readonly { cards: { seat: S; card: Card }[] }[], player: S, trickCount: number, trickSize: number
) {
  if (tricks.length !== trickCount || tricks.some(trick => trick.cards.length !== trickSize
    || new Set(trick.cards.map(play => play.seat)).size !== trickSize)
    || new Set(tricks.flatMap(trick => trick.cards.map(play => play.card.id))).size !== trickCount * trickSize) return [];
  const own = tricks.map(trick => trick.cards.find(play => play.seat === player)?.card);
  if (own.some(card => !card)) return [];
  return tricks.map((trick, index) => ({
    number: index + 1, hand: own.slice(index) as Card[],
    prefix: trick.cards.slice(0, trick.cards.findIndex(play => play.seat === player)),
    played: own[index]!, cards: trick.cards
  }));
}
