import { isTarotOudler, type TarotCard } from "./tarotDeck";
import { tarotBaseScore, tarotCardHalfPoints, tarotContract, type TarotBid, type TarotHandfulSize } from "./tarotContracts";
import { tarotTrickWinner, type TarotPlay } from "./tarotRules";
import type { Seat } from "./types";

export type TarotSide = "taker" | "defense";
export type TarotTrick = { cards: TarotPlay[]; winner: Seat };
export type TarotHandful = { seat: Seat; size: TarotHandfulSize; cards: TarotCard[] };
export const tarotSide = (seat: Seat, taker: Seat): TarotSide => seat === taker ? "taker" : "defense";
const otherSide = (side: TarotSide): TarotSide => side === "taker" ? "defense" : "taker";

export function tarotDealTrickWinner(trick: readonly TarotPlay[], previous: readonly TarotTrick[], taker: Seat) {
  if (previous.length === 17 && trick[0]?.card.kind === "excuse"
    && previous.every(played => tarotSide(played.winner, taker) === tarotSide(trick[0].seat, taker))) return trick[0];
  return tarotTrickWinner(trick);
}

export function tarotCaptureTotals(tricks: readonly TarotTrick[], taker: Seat, setAside: readonly TarotCard[] = [], asideSide: TarotSide = "taker") {
  const totals = { taker: { halfPoints: 0, bouts: 0, tricks: 0 }, defense: { halfPoints: 0, bouts: 0, tricks: 0 } };
  const capture = (card: TarotCard, side: TarotSide) => {
    totals[side].halfPoints += tarotCardHalfPoints(card);
    if (isTarotOudler(card)) totals[side].bouts++;
  };
  setAside.forEach(card => capture(card, asideSide));
  for (const [index, trick] of tricks.entries()) {
    const side = tarotSide(trick.winner, taker);
    totals[side].tricks++;
    for (const { seat, card } of trick.cards) {
      if (card.kind !== "excuse") { capture(card, side); continue; }
      const owner = tarotSide(seat, taker);
      if (index < 17) {
        capture(card, owner);
        // Enforce the half-point compensation by value, including a deferred compensation.
        if (owner !== side) { totals[owner].halfPoints--; totals[side].halfPoints++; }
      } else {
        const sweep = side === owner && tricks.slice(0, 17).every(prior => tarotSide(prior.winner, taker) === owner);
        capture(card, sweep ? owner : otherSide(owner));
      }
    }
  }
  return totals;
}

export type TarotDealResult = ReturnType<typeof scoreTarotDeal>;
export function scoreTarotDeal(bid: TarotBid, taker: Seat, tricks: readonly TarotTrick[], setAside: readonly TarotCard[],
  handfuls: readonly TarotHandful[], slamAnnounced: boolean) {
  if (tricks.length !== 18 || setAside.length !== 6) throw Error("Finish the Tarot deal before scoring.");
  const totals = tarotCaptureTotals(tricks, taker, setAside, tarotContract(bid).dog === "defenders" ? "defense" : "taker");
  const cardPoints = totals.taker.halfPoints / 2, bouts = totals.taker.bouts;
  if (totals.taker.halfPoints + totals.defense.halfPoints !== 182) throw Error("Invalid Tarot card totals.");
  const { target, countedPoints, won, margin, contractScore, multiplier } = tarotBaseScore(bid, cardPoints, bouts);
  const takerSlam = totals.taker.tricks === 18, defenseSlam = totals.defense.tricks === 18;
  const last = tricks[17];
  const petitTrick = last.cards.some(play => play.card.id === "T1") ? last
    : (takerSlam || defenseSlam) && last.cards[0].card.kind === "excuse" && last.winner === last.cards[0].seat
      && tricks[16].cards.some(play => play.card.id === "T1") ? tricks[16] : undefined;
  const petitBonus = petitTrick ? tarotSide(petitTrick.winner, taker) === "taker" ? 10 : -10 : 0;
  const handfulBonus = handfuls.reduce((sum, declaration) => sum + (declaration.size === 10 ? 20 : declaration.size === 13 ? 30 : 40), 0) * (won ? 1 : -1);
  const slamBonus = (takerSlam ? slamAnnounced ? 400 : 200 : slamAnnounced ? -200 : 0) - (defenseSlam ? 200 : 0);
  const perDefender = (contractScore + petitBonus) * multiplier + handfulBonus + slamBonus;
  const awarded = Object.fromEntries((["Tutor", "Left", "You", "Right"] as const).map(seat => [seat, seat === taker ? perDefender * 3 : -perDefender])) as Record<Seat, number>;
  return { taker, bid, won, cardPoints, countedPoints, bouts, target, margin, totals, contractScore, multiplier,
    petitBonus, handfulBonus, slamBonus, slamAnnounced, perDefender, awarded };
}
