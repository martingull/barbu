import { bridgeAuctionStatus, bridgeSideForSeat, normalizeBridgeCall } from "./bridgeAuction";
import { parseBridgeBid } from "./bridgeBidding";
import { bridgeLearningAuction, bridgeLearningCounts, bridgeLearningSelection, type BridgeLearningPosition } from "./bridgeLearning";
import type { BridgeSession } from "./bridgeSession";
import { standardDeck } from "./deck";
import { cardRank, legalCards } from "./trickTakingRules";
import { trickTakingSeats } from "./trickTakingScore";
import type { BridgeAuctionCall, Card, Seat, TableCard } from "./types";
import { bridgeControlsSeat } from "./bridgeControl";

export type BridgeAuctionMoment = {
  number: number; before: BridgeAuctionCall[]; call: string; suggested: string;
  hand: Card[]; points: number; shape: ReturnType<typeof bridgeLearningAuction>["shape"]; action: string;
};
export type BridgeCardMoment = {
  number: number; seat: Seat; played: Card; alternative?: Card; entry?: Card;
  kind: "target" | "missed-win" | "cheaper-win" | "partner-ahead" | "trump-lead" | "entry";
  cards: TableCard[]; outsideTrumps?: number; action: string; targetSide?: "declarer" | "defense";
};
export type BridgeBoardReview = { auction: BridgeAuctionMoment[]; cards: BridgeCardMoment[] };

function auctionTopic(before: BridgeAuctionCall[], call: string, suggested: string, system: BridgeSession["biddingSystem"]) {
  const bids = before.flatMap(item => { const bid = parseBridgeBid(item.call); return bid ? [{ ...bid, seat: item.seat }] : []; });
  const opening = bids[0], own = bids.filter(bid => bid.seat === "You"), partner = bids.filter(bid => bid.seat === "Tutor");
  const choice = [call, suggested].map(parseBridgeBid);
  if (!opening) return choice.some(bid => bid && bid.level >= 2) ? "strong-opening" : "bidding";
  const competitive = before.some(item => bridgeSideForSeat(item.seat) === "EW" && normalizeBridgeCall(item.call) !== "Pass");
  if (competitive) return "competitive";
  if (opening.id === "1NT" && opening.seat === "Tutor" && !own.length) {
    if (choice.some(bid => bid?.id === "2C") && system !== "barbu-natural") return "stayman";
    if (system === "standard-american" && choice.some(bid => bid?.id === "2D" || bid?.id === "2H")) return "transfers";
    return "notrump-choice";
  }
  if (own.length) return choice.some(bid => bid?.strain === "NT") ? "rebidding" : "suit-response";
  if (partner[0]?.id === "2C" || partner[0]?.level === 2) return "strong-opening";
  if (partner[0]?.level === 1 && (partner[0].strain === "H" || partner[0].strain === "S") && choice.some(bid => bid?.strain === partner[0].strain)) return "support";
  return partner[0]?.strain === "NT" ? "responding" : "suit-response";
}

export function bridgeCardDecision(position: BridgeLearningPosition, selected: string): BridgeCardMoment | undefined {
  const seat = position.currentPlayer;
  if (seat === "Unknown" || !bridgeControlsSeat(position.contract, seat)) return;
  const selection = bridgeLearningSelection(position, selected);
  if (!selection) return;
  const { card, winner, previousWinner, last, playerLed } = selection;
  const { contract, activeHand, currentTrick, completedTricks } = position;
  const trump = contract.strain === "NT" ? null : contract.strain;
  const declaring = bridgeSideForSeat(contract.declarer) === "NS";
  const action = declaring ? trump ? "suit-declarer" : "declarer" : trump ? "suit-defense" : "defense";
  const base = { number: completedTricks.length + 1, seat, played: card, action, cards: [...currentTrick, { seat, card }] };
  const choices = activeHand.filter(other => other.id !== card.id && position.legalCardIds.includes(other.id))
    .sort((a, b) => cardRank(a) - cardRank(b) || a.id.localeCompare(b.id));
  const wins = (other: Card) => bridgeLearningSelection(position, other.id)!.winner;
  const ours = (play: TableCard) => bridgeSideForSeat(play.seat) === "NS";
  if (last) {
    const alternative = choices.find(other => ours(wins(other)));
    const counts = bridgeLearningCounts(completedTricks, contract);
    const needed = declaring ? contract.target - counts.declarer : 14 - contract.target - counts.defenders;
    const opposingNeeded = declaring ? 14 - contract.target - counts.defenders : contract.target - counts.declarer;
    if (needed > 0 && opposingNeeded > 0 && (ours(winner) && needed === 1 || !ours(winner) && alternative && (needed === 1 || opposingNeeded === 1))) {
      return { ...base, kind: "target", alternative: !ours(winner) ? alternative : undefined, targetSide: declaring ? "declarer" : "defense" };
    }
    if (!ours(winner) && alternative) return { ...base, kind: "missed-win", alternative };
    if (winner.seat === seat) {
      const keep = previousWinner && ours(previousWinner) && choices.find(other => wins(other).seat === previousWinner.seat);
      if (keep) return { ...base, kind: "partner-ahead", alternative: keep };
      const cheaper = choices.find(other => other.suit === card.suit && cardRank(other) < cardRank(card) && wins(other).seat === seat);
      if (cheaper) return { ...base, kind: "cheaper-win", alternative: cheaper };
    }
  }
  if (!playerLed || !choices.length) return;
  const visible = [...position.playerHand, ...(position.dummyHand ?? []), ...(position.declarerHand ?? []), ...completedTricks.flatMap(trick => trick.cards.map(play => play.card)), ...currentTrick.map(play => play.card)];
  const known = new Set(visible.map(item => item.id));
  const outside = standardDeck().filter(item => !known.has(item.id));
  if (trump && card.suit === trump) return { ...base, kind: "trump-lead", outsideTrumps: outside.filter(item => item.suit === trump).length };
  const northHand = contract.declarer === "You" ? position.dummyHand : position.declarerHand;
  if (declaring && northHand) {
    const otherHand = seat === "You" ? northHand : position.playerHand;
    const entry = [...otherHand].sort((a, b) => cardRank(a) - cardRank(b)).find(other => other.suit === card.suit && cardRank(other) > cardRank(card)
      && outside.every(unseen => unseen.suit !== other.suit || cardRank(unseen) < cardRank(other)));
    const established = otherHand.some(other => other.suit !== card.suit && outside.every(unseen => unseen.suit !== other.suit || cardRank(unseen) < cardRank(other)));
    if (entry && established) return { ...base, kind: "entry", entry, action: "declarer" };
  }
}

// Review the original recorded decisions, never replay newer computer policies or
// expose cards which were not yet visible at that point of the board.
export function bridgeCompletedReview(session: BridgeSession): BridgeBoardReview {
  const hand = session.fullHand, tricks = hand.completedTricks, contract = hand.bridgeContract;
  const dealer = hand.bridgeDealer ?? "You";
  const passedOut = session.view === "bridgeAuction" && bridgeAuctionStatus(session.auctionCalls, trickTakingSeats.indexOf(dealer)).passedOut;
  const complete = session.view === "fullHand" && hand.status === "complete" && contract && tricks.length === 13
    && tricks.every(trick => trick.cards.length === 4) && new Set(tricks.flatMap(trick => trick.cards.map(play => play.card.id))).size === 52;
  if (!passedOut && !complete) return { auction: [], cards: [] };
  const original = passedOut ? hand.playerHand : tricks.flatMap(trick => trick.cards.filter(play => play.seat === "You").map(play => play.card));
  const auction = original.length !== 13 ? [] : session.auctionCalls.flatMap((item, index) => {
    if (item.seat !== "You") return [];
    const call = normalizeBridgeCall(item.call), before = session.auctionCalls.slice(0, index);
    if (!call) return [];
    const facts = bridgeLearningAuction({ playerHand: original, calls: before, dealer, system: session.biddingSystem }, call);
    if (!facts.legal || !facts.suggested) return [];
    return [{ number: index + 1, before, call, suggested: facts.suggested, hand: original, points: facts.points, shape: facts.shape,
      action: auctionTopic(before, call, facts.suggested, session.biddingSystem) }];
  });
  const cards: BridgeCardMoment[] = [];
  if (complete && contract) for (const [index, trick] of tricks.entries()) {
    for (const [offset, play] of trick.cards.entries()) {
      if (!bridgeControlsSeat(contract, play.seat) || play.seat === "Tutor" && contract.declarer === "Tutor"
        && index * 4 + offset < (hand.bridgeNorthControlFrom ?? 52)) continue;
      const currentTrick = trick.cards.slice(0, offset);
      const remaining = (seat: Seat) => [...trick.cards.slice(offset), ...tricks.slice(index + 1).flatMap(item => item.cards)]
        .filter(item => item.seat === seat).map(item => item.card);
      const playerHand = remaining("You"), dummyHand = index > 0 || offset > 0 ? remaining(contract.dummy) : undefined;
      const declarerHand = contract.declarer === "Tutor" && index * 4 + offset >= (hand.bridgeNorthControlFrom ?? 52)
        ? remaining("Tutor") : undefined;
      const activeHand = play.seat === "You" ? playerHand : declarerHand ?? dummyHand ?? [];
      const position = { contract, currentPlayer: play.seat, currentTrick, completedTricks: tricks.slice(0, index), playerHand, dummyHand, declarerHand,
        activeHand, legalCardIds: legalCards(activeHand, currentTrick[0]?.card.suit).map(card => card.id) };
      const moment = bridgeCardDecision(position, play.card.id);
      if (moment) cards.push({ ...moment, cards: trick.cards });
    }
  }
  return { auction, cards };
}

const priority = (moment: BridgeCardMoment) => moment.kind === "target" && moment.alternative ? 0 : moment.kind === "missed-win" ? 1
  : moment.alternative ? 2 : moment.kind === "target" ? 3 : 4;
export function bridgeReviewMoments(review: BridgeBoardReview) {
  const auction = review.auction.find(moment => moment.call !== moment.suggested) ?? review.auction[0];
  const ranked = [...review.cards].sort((a, b) => priority(a) - priority(b) || a.number - b.number);
  const first = ranked[0];
  const second = first && (ranked.find(moment => moment.number !== first.number && !moment.alternative && moment.kind !== first.kind)
    ?? ranked.find(moment => moment.number !== first.number && moment.kind !== first.kind));
  return { auction, cards: [first, second].filter((moment): moment is BridgeCardMoment => !!moment).sort((a, b) => a.number - b.number), preferred: first };
}
