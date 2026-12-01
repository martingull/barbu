import type { Card, Suit } from "../domain/types";

export const suitFileNames: Readonly<Record<Suit, string>> = {
  C: "clubs",
  D: "diamonds",
  H: "hearts",
  S: "spades"
};

function rankFileName(rank: string): string {
  switch (rank) {
    case "A": return "ace";
    case "J": return "jack";
    case "Q": return "queen";
    case "K": return "king";
    default: return rank;
  }
}

export function cardImagePath(card: Pick<Card, "rank" | "suit">): string {
  if (card.rank === "Joker") return `/cards/PNG-cards-1.3/${card.suit === "H" ? "red" : "black"}_joker.png`;
  return `/cards/cards/${rankFileName(card.rank)}_of_${suitFileNames[card.suit]}.png`;
}
