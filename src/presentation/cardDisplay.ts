import type { Card, Seat, Suit } from "../domain/types";
import { sortCardsForDisplay } from "./cardOrdering";

export const compassSeatLabels: Record<Seat, string> = {
  Tutor: "North", Right: "East", You: "South", Left: "West"
};

export const partnershipSeatLabels: Record<Seat, string> = { ...compassSeatLabels, You: "You" };
export const partnershipSeatLabel = (seat: Seat) => partnershipSeatLabels[seat];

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
