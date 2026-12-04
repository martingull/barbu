import { standardDeck } from "./deck";
import { bridgeHandEngine } from "./handEngine";
import { transitionReviewedHand, type ReviewedHand, type ReviewedHandEvent } from "./reviewedHand";
import { applyBrowserBridgeAuction } from "./trickTakingHand";
import type { CompletedHandTrick } from "./types";

export const bridgeMiniLength = 4;
export const bridgeBothHandsLength = 3;

export function createBridgeBothHandsMiniHand(): ReviewedHand {
  const deck = standardDeck();
  const hands = [["AH", "KC", "2D"], ["QH", "QC", "3D"], ["KH", "AC", "AD"], ["JH", "JC", "4D"]]
    .map(ids => ids.map(id => deck.find(card => card.id === id)!));
  const fullHand = applyBrowserBridgeAuction({ ...bridgeHandEngine.start({ seed: 0 }), hands },
    { label: "1NT", level: 1, target: 7, strain: "NT", declarer: "Tutor", dummy: "You", vulnerability: "None" }, []);
  return { fullHand, fullHandReviewTrickCount: 0 };
}

export function bridgeBothHandsGoalMet(tricks: readonly CompletedHandTrick[]) {
  return tricks.length === bridgeBothHandsLength && tricks.every(trick => trick.winnerIndex % 2 === 0);
}

export function createBridgeMiniHand(): ReviewedHand {
  const deck = standardDeck();
  // North, East, South, West. West's only exit after winning the club ace is a diamond.
  const hands = [["AD", "2D", "KC", "QC"], ["4D", "5D", "3C", "AH"],
    ["KD", "3D", "2C", "2H"], ["6D", "7D", "QD", "AC"]]
    .map(ids => ids.map(id => deck.find(card => card.id === id)!));
  const fullHand = applyBrowserBridgeAuction({ ...bridgeHandEngine.start({ seed: 0 }), hands },
    { label: "1NT", level: 1, target: 7, strain: "NT", declarer: "You", dummy: "Tutor", vulnerability: "None" }, []);
  return { fullHand, fullHandReviewTrickCount: 0 };
}

export function bridgeEntryGoalMet(tricks: readonly CompletedHandTrick[]) {
  const clubAce = tricks.findIndex(t => t.cards.some(p => p.card.id === "AC"));
  const entry = tricks.findIndex(t => t.winner === "Tutor" && t.cards.some(p => p.seat === "Tutor" && p.card.id === "AD"));
  return clubAce >= 0 && entry > clubAce && tricks.slice(entry + 1).some(t =>
    t.winner === "Tutor" && t.cards.some(p => p.seat === "Tutor" && p.card.suit === "C"));
}

export function transitionBridgeMiniHand(session: ReviewedHand, event: ReviewedHandEvent) {
  return transitionReviewedHand(session, event, bridgeHandEngine, { reviewLastTrick: true });
}
