import type { Card, FullHandState, Suit } from "./types";
import { cardRank, legalCards, trickWinner } from "./trickTakingRules";
import { trickTakingSeats as seats } from "./trickTakingScore";
import { defaultOpponentProfile, type OpponentProfile } from "./opponentProfiles";

export function bridgePositionFromHand(state: FullHandState) {
  const player = state.currentPlayerIndex;
  const declarer = seats.indexOf(state.bridgeContract?.declarer ?? "You");
  const declaring = player % 2 === declarer % 2;
  const revealed = state.currentTrick.length > 0 || state.completedTricks.length > 0;
  return { player, declaring, hand: state.hands[player], trump: state.trumpSuit ?? null,
    partner: declaring ? state.hands[(player + 2) % 4] : [],
    opposingDummy: !declaring && revealed ? state.hands[(declarer + 2) % 4] : [],
    trick: state.currentTrick, history: state.completedTricks };
}
export type BridgePosition = ReturnType<typeof bridgePositionFromHand>;
const suits: Suit[] = ["C", "D", "S", "H"];
const order = (a: Card, b: Card) => cardRank(a) - cardRank(b) || suits.indexOf(a.suit) - suits.indexOf(b.suit);
const low = (cards: Card[]) => [...cards].sort(order)[0];
const high = (cards: Card[]) => [...cards].sort(order).at(-1);

export function chooseBridgeCard(position: BridgePosition, profile: OpponentProfile = defaultOpponentProfile): Card | undefined {
  const { player, declaring, hand, partner, opposingDummy, trump, trick, history } = position;
  const led = trick[0]?.card.suit, legal = legalCards(hand, led);
  if (!legal.length) return undefined;
  const plain = legal.filter(card => card.suit !== trump);
  const discard = low(plain) ?? low(legal);
  const winner = trickWinner(trick, trump);
  const partnerWinning = winner && seats.indexOf(winner.seat) % 2 === player % 2;
  const winners = legal.filter(card => trickWinner([...trick, { seat: seats[player], card }], trump)?.seat === seats[player]);
  if (profile === "jack") return !led ? high(legal) : high(winners) ?? low(legal);
  if (profile === "dame") {
    if (!led) return high(plain) ?? high(legal);
    return partnerWinning ? discard : low(winners) ?? discard;
  }
  const known = [...hand, ...partner, ...opposingDummy, ...trick.map(play => play.card),
    ...history.flatMap(completed => completed.cards.map(play => play.card))];
  const master = (card: Card) => {
    for (let rank = cardRank(card) + 1; rank <= 14; rank++) {
      const matches = (other: Card) => other.suit === card.suit && cardRank(other) === rank;
      if (!known.some(matches) || opposingDummy.some(matches)) return false;
    }
    return true;
  };
  const longest = (cards: Card[], highRank: boolean) => {
    const count = (card: Card) => legal.filter(other => other.suit === card.suit).length;
    return [...cards].sort((a, b) => count(b) - count(a)
      || (highRank ? -1 : 1) * (cardRank(a) - cardRank(b)) || suits.indexOf(a.suit) - suits.indexOf(b.suit))[0];
  };
  if (!led) {
    if (declaring) {
      if (trump && known.filter(card => card.suit === trump).length < 13) {
        const lead = high(legal.filter(card => card.suit === trump));
        if (lead) return lead;
      }
      for (const suit of ["C", "D", "H", "S"]) {
        if (suit === trump) continue;
        if (partner.some(card => card.suit === suit && card.rank === "A") && partner.some(card => card.suit === suit && card.rank === "Q")
          && !known.some(card => card.suit === suit && card.rank === "K")) {
          const lead = low(legal.filter(card => card.suit === suit));
          if (lead) return lead;
        }
      }
      return longest(plain.filter(master), true) ?? longest(plain, true) ?? high(legal);
    }
    let candidates = plain.length ? plain : legal;
    if (trump) {
      const supported = candidates.filter(card => !candidates.some(held => held.suit === card.suit && held.rank === "A")
        || candidates.some(held => held.suit === card.suit && held.rank === "K"));
      if (supported.length) candidates = supported;
    }
    const suit = longest(candidates, false).suit;
    const holding = legal.filter(card => card.suit === suit).sort((a, b) => cardRank(b) - cardRank(a));
    const length = trump ? 2 : 3;
    const sequence = holding.length >= length && cardRank(holding[0]) >= 12
      && holding.slice(1, length).every((card, i) => cardRank(card) === cardRank(holding[0]) - i - 1);
    return sequence ? holding[0] : !trump && holding.length >= 4 ? holding[3] : holding.at(-1);
  }
  if (legal.every(card => card.suit === led)) {
    if (partnerWinning) return low(legal);
    if (trick.length === 2) {
      const queen = winners.find(card => card.rank === "Q");
      if (declaring && queen && legal.some(card => card.rank === "A") && !known.some(card => card.suit === queen.suit && card.rank === "K")) return queen;
      return high(winners) ?? low(legal);
    }
    if (trick.length === 1 && !legal.some(master)) return low(legal);
    return low(winners) ?? low(legal);
  }
  return partnerWinning ? discard : low(winners.filter(card => card.suit === trump)) ?? discard;
}
