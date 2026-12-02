import { isTarotOudler, type TarotCard } from "./tarotDeck";

export const tarotBids = ["Prise", "Garde", "Garde sans", "Garde contre"] as const;
export type TarotBid = typeof tarotBids[number];

const contracts = {
  Prise: { multiplier: 1, dog: "pick-up" },
  Garde: { multiplier: 2, dog: "pick-up" },
  "Garde sans": { multiplier: 4, dog: "taker" },
  "Garde contre": { multiplier: 6, dog: "defenders" }
} as const satisfies Record<TarotBid, { multiplier: number; dog: string }>;

export function tarotContract(bid: TarotBid) {
  return contracts[bid];
}

export function tarotLegalCalls(bid?: TarotBid) {
  return ["Pass", ...tarotBids.slice(bid ? tarotBids.indexOf(bid) + 1 : 0)] as const;
}

export function tarotDogDiscardCandidates(hand: readonly TarotCard[]) {
  const suited = hand.filter(card => card.kind === "suited" && card.rank !== "K");
  if (suited.length >= 6) return suited;
  return [...suited, ...hand.filter(card => card.kind === "trump" && !isTarotOudler(card))];
}

export function tarotDiscardOptions(hand: readonly TarotCard[], selected: readonly string[] = []) {
  const suited = hand.filter(card => card.kind === "suited" && card.rank !== "K");
  const trumpLimit = Math.max(0, 6 - suited.length);
  const chosenTrumps = hand.filter(card => card.kind === "trump" && selected.includes(card.id)).length;
  return tarotDogDiscardCandidates(hand).filter(card => selected.includes(card.id)
    || (selected.length < 6 && (card.kind === "suited" || chosenTrumps < trumpLimit)));
}

export function tarotValidDiscard(hand: readonly TarotCard[], ids: readonly string[]) {
  if (ids.length !== 6 || new Set(ids).size !== 6) return false;
  const eligible = tarotDogDiscardCandidates(hand);
  return ids.every(id => eligible.some(card => card.id === id))
    && hand.filter(card => card.kind === "trump" && ids.includes(card.id)).length
      <= Math.max(0, 6 - hand.filter(card => card.kind === "suited" && card.rank !== "K").length);
}

export const tarotHandfulSizes = [10, 13, 15] as const;
export type TarotHandfulSize = typeof tarotHandfulSizes[number];
export function tarotHandfulOptions(hand: readonly TarotCard[]) {
  const count = hand.filter(card => card.kind !== "suited").length;
  return tarotHandfulSizes.filter(size => count >= size);
}
export function tarotHandfulCards(hand: readonly TarotCard[], size: TarotHandfulSize): TarotCard[] {
  if (!tarotHandfulOptions(hand).includes(size)) throw Error("Not enough trumps to show that handful.");
  const trumps = hand.filter(card => card.kind === "trump").sort((a, b) => a.rank - b.rank);
  // The Excuse may be exposed only when every numbered trump is also shown.
  return trumps.length >= size ? trumps.slice(0, size) : [...trumps, hand.find(card => card.kind === "excuse")!];
}

export function tarotCardHalfPoints(card: TarotCard) {
  if (isTarotOudler(card)) return 9;
  if (card.kind !== "suited") return 1;
  switch (card.rank) {
    case "K": return 9;
    case "Q": return 7;
    case "C": return 5;
    case "J": return 3;
    default: return 1;
  }
}

export const tarotTargets = [56, 51, 41, 36] as const;

export function tarotBaseScore(bid: TarotBid, cardPoints: number, bouts: number) {
  const target = tarotTargets[bouts];
  if (target === undefined) throw Error("Invalid Tarot bout count.");
  const won = cardPoints >= target;
  // Allocate an odd half point to the winning side before computing the margin.
  const countedPoints = won ? Math.ceil(cardPoints) : Math.floor(cardPoints);
  const margin = countedPoints - target;
  const contractScore = (25 + Math.abs(margin)) * (won ? 1 : -1);
  return { target, countedPoints, margin, won, contractScore, multiplier: tarotContract(bid).multiplier };
}

// Basic settlement for examples without bonuses.
export function tarotBasicSettlement(bid: TarotBid, cardPoints: number, bouts: 0 | 1 | 2 | 3) {
  const { target, margin, won, contractScore, multiplier } = tarotBaseScore(bid, cardPoints, bouts);
  const amount = contractScore * multiplier;
  return { target, margin, won, taker: 3 * amount, defender: -amount };
}
