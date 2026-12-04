import { bridgeSideForSeat } from "./bridgeAuction";
import type { BridgeContractState, FullHandState, Seat } from "./types";

export function bridgeControlsSeat(contract: BridgeContractState | undefined, seat: Seat | "Unknown") {
  return seat === "You" || seat === "Tutor" && !!contract && bridgeSideForSeat(contract.declarer) === "NS";
}

// South remains the auction hand. During play the learner directs both declaring hands.
export function bridgeActivePlay(hand: FullHandState) {
  const dummySeat = hand.bridgeContract?.dummy ?? "Tutor";
  const declarerSeat = hand.bridgeContract?.declarer ?? "You";
  const declares = bridgeSideForSeat(declarerSeat) === "NS";
  const activeSeat = hand.currentPlayer === "Tutor" && declares ? "Tutor" : "You";
  const isDummyTurn = declares && activeSeat === dummySeat;
  return { dummySeat, declarerSeat, declares, activeSeat, isDummyTurn,
    cards: activeSeat === "You" ? hand.playerHand : isDummyTurn ? hand.dummyHand ?? [] : hand.bridgeDeclarerHand ?? [],
    legalCardIds: activeSeat === "You" ? hand.legalCardIds : isDummyTurn ? hand.dummyLegalCardIds ?? [] : hand.bridgeDeclarerLegalCardIds ?? [] };
}
