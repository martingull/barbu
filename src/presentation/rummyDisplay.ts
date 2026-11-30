import type { Meld } from "../domain/rummyMelds";
import { rummyRank } from "../domain/rummyMelds";
import type { Card } from "../domain/types";
import { formatCardLabel } from "./cardDisplay";
import { displaySuitOrder, sortCardsForDisplay } from "./cardOrdering";

export function compareGinCardsForDisplay(left: Card, right: Card) {
  return displaySuitOrder[left.suit] - displaySuitOrder[right.suit] || rummyRank(left) - rummyRank(right);
}

export function formatGinCardList(cards: readonly Card[]) {
  return sortCardsForDisplay(cards, compareGinCardsForDisplay).map(formatCardLabel).join(", ");
}

export function formatRummyMeld(meld: Meld) {
  return formatGinCardList(meld.cards);
}
