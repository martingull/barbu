import type { Card, FullHandState, Seat, TableCard } from "./types";
import { cardRank, trickWinner } from "./trickTakingRules";
import { legalSpadesCards, spadesHaveBeenBroken } from "./spadesRules";
import { originalSpadesCards, spadesBidFromId, suggestedSpadesBidForCards, type SpadesBidState } from "./spadesBidding";
import { spadesBooksForSide, spadesTrickCounts } from "./spadesScoring";
import { trickTakingSeats } from "./trickTakingScore";
import { defaultOpponentProfile, type OpponentProfile } from "./opponentProfiles";

export type SpadesPosition = {
  hand: Card[]; player: number; trick: TableCard[]; history: FullHandState["completedTricks"]; bids: SpadesBidState;
};

export function spadesPositionFromHand(state: FullHandState): SpadesPosition {
  // Session play has locked public bids. Retain the legacy hand-only estimate for old fixtures.
  const bids = state.spadesBids ?? Object.fromEntries(trickTakingSeats.map((seat, index) => [seat,
    spadesBidFromId(state.id, index) ?? suggestedSpadesBidForCards(originalSpadesCards(state, seat))])) as SpadesBidState;
  return { hand: state.hands[state.currentPlayerIndex], player: state.currentPlayerIndex,
    trick: state.currentTrick, history: state.completedTricks, bids };
}

const suits = ["C", "D", "S", "H"];
const compare = (a: Card, b: Card) => cardRank(a) - cardRank(b) || suits.indexOf(a.suit) - suits.indexOf(b.suit);
const low = (cards: Card[]) => [...cards].sort(compare)[0];
const high = (cards: Card[]) => [...cards].sort(compare).at(-1);
function fromLongest(cards: Card[], highRank: boolean) {
  const length = (card: Card) => cards.filter(other => other.suit === card.suit).length;
  return [...cards].sort((a, b) => length(b) - length(a)
    || (highRank ? -1 : 1) * (cardRank(a) - cardRank(b)) || suits.indexOf(a.suit) - suits.indexOf(b.suit))[0];
}

export function chooseSpadesCard(position: SpadesPosition, profile: OpponentProfile = defaultOpponentProfile): Card | undefined {
  const { player, trick, history, hand, bids } = position;
  const seat = trickTakingSeats[player];
  const partner = trickTakingSeats[(player + 2) % 4];
  const counts = spadesTrickCounts(history);
  const intactNil = (seat: Seat) => bids[seat] === 0 && counts[seat] === 0;
  const currentPlayerNil = intactNil(seat), partnerNil = intactNil(partner);
  const currentWinner = trickWinner(trick, "S")?.seat;
  const partnerWinning = currentWinner === partner;
  const opponentNil = trickTakingSeats.some((other, index) => index % 2 !== player % 2 && intactNil(other));
  const opponentNilWinning = currentWinner !== undefined && trickTakingSeats.indexOf(currentWinner) % 2 !== player % 2 && intactNil(currentWinner);
  const books = spadesBooksForSide(counts, bids, [seat, partner]);
  const sideHasContract = books.won >= books.bid;
  const broken = spadesHaveBeenBroken({ currentTrick: trick, completedTricks: history });
  const led = trick[0]?.card.suit;
  const legal = legalSpadesCards(hand, led, broken);
  const plain = legal.filter(card => card.suit !== "S");
  const wins = (card: Card) => trickWinner([...trick, { seat, card }], "S")?.seat === seat;
  const winners = legal.filter(wins), losers = legal.filter(card => !wins(card));

  if (profile !== "barbu") {
    if (currentPlayerNil) return led ? high(losers) ?? low(legal) : low(plain) ?? low(legal);
    if (!led) return profile === "jack" ? high(legal) : high(plain) ?? high(legal);
    if (profile === "jack") return high(winners) ?? low(plain) ?? low(legal);
    if (partnerNil && partnerWinning) return low(winners) ?? low(legal);
    if (partnerWinning) return low(plain) ?? low(legal);
    return low(winners) ?? low(plain) ?? low(legal);
  }

  if (!led) {
    if (currentPlayerNil) return fromLongest(plain, false) ?? low(legal);
    if (partnerNil) return fromLongest(plain, true) ?? high(legal);
    if (sideHasContract || opponentNil) return fromLongest(plain, false) ?? low(legal);
    if (broken) {
      const highSpade = high(legal.filter(card => card.suit === "S"));
      if (highSpade) return highSpade;
    }
    return fromLongest(plain, true) ?? high(legal);
  }
  if (legal.every(card => card.suit === led)) {
    if (currentPlayerNil) return high(losers) ?? low(legal);
    if (partnerNil && partnerWinning) return low(winners) ?? low(legal);
    if (opponentNilWinning || sideHasContract) return high(losers) ?? low(legal);
    if (partnerWinning) return low(legal);
    return low(winners) ?? low(legal);
  }
  if (currentPlayerNil) return high(losers) ?? low(plain) ?? low(legal);
  if (partnerNil && partnerWinning) return low(winners.filter(card => card.suit === "S")) ?? low(legal);
  if (opponentNilWinning) return low(losers.filter(card => card.suit !== "S")) ?? low(losers) ?? low(legal);
  if (sideHasContract || partnerWinning) return low(plain) ?? low(legal);
  return low(winners.filter(card => card.suit === "S")) ?? high(plain) ?? low(legal);
}
