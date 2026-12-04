import type { Card, Seat, Suit } from "../domain/types";
import { sortCardsForDisplay } from "./cardOrdering";
import { compassSeatLabels } from "../domain/seatPositions";
export { compassSeatLabels, compassSeatNames } from "../domain/seatPositions";

export const partnershipSeatLabels = compassSeatLabels;
export const partnershipSeatLabel = (seat: Seat) => partnershipSeatLabels[seat];
export const seatActorLabel = (seat: Seat) => seat === "You" ? "You" : compassSeatLabels[seat];

const suitSymbols: Record<Suit, string> = {
  C: "♣",
  D: "♦",
  H: "♥",
  S: "♠"
};

const symbolBySuitCode: Record<string, string> = suitSymbols;

export function suitSymbol(suit: Suit) {
  return suitSymbols[suit];
}

export function formatCardLabel(card: Pick<Card, "rank" | "suit">) {
  if (card.rank === "Joker") return card.suit === "H" ? "Red joker" : "Black joker";
  return `${card.rank}${suitSymbol(card.suit)}`;
}

export function formatCardList(cards: Pick<Card, "rank" | "suit">[]) {
  return sortCardsForDisplay(cards).map(formatCardLabel).join(", ");
}

export function formatCardText(text: string) {
  return text.replace(/\b(10|[2-9JQKA])([CDHS])\b/g, (_match, rank: string, suit: string) => {
    return `${rank}${symbolBySuitCode[suit] ?? suit}`;
  });
}
