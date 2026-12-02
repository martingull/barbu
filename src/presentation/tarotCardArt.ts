import type { TarotCard } from "../domain/tarotDeck";
import { cardImagePath, suitFileNames, type IllustratedCard } from "./cardArt";

export function tarotCardImagePath(card: TarotCard): string {
  if (card.kind === "suited" && card.rank !== "C") return cardImagePath(card);
  const filename = card.kind === "suited" ? `cavalier_of_${suitFileNames[card.suit]}`
    : card.kind === "trump" ? `trump_${String(card.rank).padStart(2, "0")}`
    : "excuse";
  return new URL(`../assets/tarot/${filename}.webp`, import.meta.url).href;
}

export function tarotCardLabel(card: TarotCard): string {
  if (card.kind === "excuse") return "The Excuse";
  if (card.kind === "trump") return `Trump ${card.rank}`;
  const rank = ({ A: "Ace", K: "King", Q: "Queen", C: "Cavalier", J: "Jack" } as Record<string, string>)[card.rank] ?? card.rank;
  return `${rank} of ${suitFileNames[card.suit]}`;
}

export function tarotCardArt(card: TarotCard): IllustratedCard {
  return { id: card.id, label: tarotCardLabel(card), imageSrc: tarotCardImagePath(card) };
}
