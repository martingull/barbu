import { displaySuitOrder } from "./cardOrdering";
import { beloteCardRank } from "../domain/beloteRules";
import type { Card, Suit } from "../domain/types";
import { compassSeatNames } from "./cardDisplay";
export const beloteSeatNames = compassSeatNames;
export const beloteSuitNames: Record<Suit, string> = { C: "Clubs", D: "Diamonds", H: "Hearts", S: "Spades" };
export const compareBeloteCards = (trump: Suit) => (a: Card, b: Card) => displaySuitOrder[a.suit] - displaySuitOrder[b.suit] || beloteCardRank(b, trump) - beloteCardRank(a, trump);
