import type { BridgeAuctionCall, BridgeContractState, Card, CompletedHandTrick, FullHandState, Seat, Suit } from "./types";
import { bridgeLegalCallOptions, bridgeSideForSeat } from "./bridgeAuction";
import { trickWinner } from "./trickTakingRules";
import { trickLearningSelection } from "./trickTakingLearning";
import { bridgeHighCardPoints, bridgeIsBalanced, bridgeSuitCount, parseBridgeBid, suggestBridgeCall } from "./bridgeBidding";
import { bridgeBiddingSystems, type BridgeBiddingSystemId } from "./bridgeSystems";
import { trickTakingSeats } from "./trickTakingScore";

export type BridgeAuctionLearningPosition = {
  playerHand: Card[]; calls: BridgeAuctionCall[]; dealer: Seat; system: BridgeBiddingSystemId;
};

export function bridgeLearningAuction(position: BridgeAuctionLearningPosition, selectedCall: string) {
  const { playerHand, calls, dealer, system } = position;
  const legal = bridgeLegalCallOptions(calls, "You", trickTakingSeats.indexOf(dealer));
  const profile = bridgeBiddingSystems[system];
  const points = bridgeHighCardPoints(playerHand), balanced = bridgeIsBalanced(playerHand);
  const shape = Object.fromEntries((["S", "H", "D", "C"] as Suit[]).map(suit => [suit, bridgeSuitCount(playerHand, suit)])) as Record<Suit, number>;
  const bids = calls.filter(call => parseBridgeBid(call.call));
  const bid = parseBridgeBid(selectedCall);
  const opening = !bids.length;
  const range = opening && (bid?.id === "1NT" || bid?.id === "2NT")
    ? bid.id === "1NT" ? profile.oneNt : profile.twoNt : undefined;
  const ownIndex = calls.reduce((last, call, index) => call.seat === "You" ? index : last, -1);
  return { points, balanced, shape, opening, legal: legal.includes(selectedCall),
    suggested: legal.length ? suggestBridgeCall(playerHand, "You", calls, legal, system) : undefined,
    notrump: range ? { low: range[0], high: range[1], pointsFit: points >= range[0] && points <= range[1], shapeFit: balanced } : undefined,
    major: opening && bid?.level === 1 && (bid.strain === "H" || bid.strain === "S")
      ? { length: shape[bid.strain], minimum: profile.majorLength } : undefined,
    lastCall: ownIndex >= 0 ? { call: calls[ownIndex].call, before: calls.slice(0, ownIndex) } : undefined };
}

// Coaching receives only South's cards, exposed dummy and public play, never a deal seed or hidden hands.
export function bridgeLearningPosition(hand: FullHandState) {
  const contract = hand.bridgeContract!;
  const isDummyTurn = bridgeSideForSeat(contract.declarer) === "NS" && hand.currentPlayer === contract.dummy;
  return { contract, currentPlayer: hand.currentPlayer, currentTrick: hand.currentTrick,
    completedTricks: hand.completedTricks, playerHand: hand.playerHand, dummyHand: hand.dummyHand,
    activeHand: isDummyTurn ? hand.dummyHand ?? [] : hand.playerHand,
    legalCardIds: isDummyTurn ? hand.dummyLegalCardIds ?? [] : hand.legalCardIds };
}
export type BridgeLearningPosition = ReturnType<typeof bridgeLearningPosition>;

export function bridgeLearningSelection(position: BridgeLearningPosition, selectedId: string) {
  if (position.currentPlayer === "Unknown") return null;
  return trickLearningSelection({ playerHand: position.activeHand, legalCardIds: position.legalCardIds,
    currentTrick: position.currentTrick }, selectedId,
  position.contract.strain === "NT" ? null : position.contract.strain, position.currentPlayer);
}

export function bridgeLearningCounts(tricks: CompletedHandTrick[], contract: BridgeContractState) {
  const declarer = tricks.filter(trick => trick.winner !== "Unknown" && bridgeSideForSeat(trick.winner) === bridgeSideForSeat(contract.declarer)).length;
  return { declarer, defenders: tricks.length - declarer, needed: Math.max(0, contract.target - declarer) };
}

export function bridgeLearningTrick(trick: CompletedHandTrick, contract: BridgeContractState) {
  const winner = trickWinner(trick.cards, contract.strain === "NT" ? null : contract.strain);
  if (!winner) return null;
  return { winner, lead: trick.cards[0], trumped: winner.card.suit === contract.strain,
    declaring: bridgeSideForSeat(winner.seat) === bridgeSideForSeat(contract.declarer) };
}

export function bridgeLearningRecap(tricks: CompletedHandTrick[], contract: BridgeContractState) {
  const decisive = tricks.findIndex((_, index) => {
    const counts = bridgeLearningCounts(tricks.slice(0, index + 1), contract);
    return counts.needed === 0 || counts.defenders > 13 - contract.target;
  });
  return [...new Set([0, decisive, tricks.length - 1].filter(index => index >= 0 && index < tricks.length))]
    .map(index => ({ number: index + 1, trick: tricks[index], kind: index === decisive ? "contract" : index === 0 ? "opening" : "last" }));
}

export function bridgeLearningRecommendation(tricks: CompletedHandTrick[], contract?: BridgeContractState) {
  if (!contract) return "bidding";
  if (contract.dummy === "You") return "dummy";
  if (bridgeSideForSeat(contract.declarer) === "EW") return "defense";
  const decisive = bridgeLearningRecap(tricks, contract).find(moment => moment.kind === "contract");
  return decisive?.trick.winner === contract.dummy ? "dummy" : "declarer";
}
