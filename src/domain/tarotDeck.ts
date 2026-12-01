import type { Suit } from "./types";

export const tarotSuitRanks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "C", "Q", "K"] as const;
const trumpRanks = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21] as const;
const suits: readonly Suit[] = ["C", "D", "H", "S"];

type TarotSuitRank = typeof tarotSuitRanks[number];
type TarotTrumpRank = typeof trumpRanks[number];

export type TarotCard =
  | { kind: "suited"; id: `${TarotSuitRank}${Suit}`; suit: Suit; rank: TarotSuitRank }
  | { kind: "trump"; id: `T${TarotTrumpRank}`; rank: TarotTrumpRank }
  | { kind: "excuse"; id: "EX" };

export function tarotDeck(): TarotCard[] {
  return [
    ...suits.flatMap(suit => tarotSuitRanks.map((rank): TarotCard => ({ kind: "suited", id: `${rank}${suit}`, rank, suit }))),
    ...trumpRanks.map((rank): TarotCard => ({ kind: "trump", id: `T${rank}`, rank })),
    { kind: "excuse", id: "EX" }
  ];
}

export function isTarotOudler(card: TarotCard): boolean {
  return card.kind === "excuse" || (card.kind === "trump" && (card.rank === 1 || card.rank === 21));
}
