import type { TarotCard } from "../domain/tarotDeck";
import { cardImagePath, suitFileNames } from "./cardArt";

export function tarotCardImagePath(card: TarotCard): string {
  if (card.kind === "suited" && card.rank !== "C") return cardImagePath(card);
  const filename = card.kind === "suited" ? `cavalier_of_${suitFileNames[card.suit]}`
    : card.kind === "trump" ? `trump_${String(card.rank).padStart(2, "0")}`
    : "excuse";
  return new URL(`../assets/tarot/${filename}.webp`, import.meta.url).href;
}
