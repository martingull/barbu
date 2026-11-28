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
