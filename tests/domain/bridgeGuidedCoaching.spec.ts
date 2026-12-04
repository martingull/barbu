import { expect, test } from "@playwright/test";
import { standardDeck } from "../../src/domain/deck";
import { bridgeLearningAuction, bridgeLearningPosition, bridgeLearningSelection, bridgeLearningRecommendation } from "../../src/domain/bridgeLearning";
import { bridgeAuctionGuidance, bridgeControlSummary, bridgeGuidance, bridgeGuidedReview, bridgeGuidedRecommendation } from "../../src/features/bridge/bridgeGuidance";
import { createBridgeSession } from "../../src/domain/bridgeSession";
import { guidedLessonRecommendation } from "../../src/features/guidedHandFeature";
import { bridgeDefinitionFor } from "../../src/games/bridge";
import type { BridgeAuctionCall, BridgeContractState, Card, CompletedHandTrick, Seat } from "../../src/domain/types";

const card = (id: string): Card => standardDeck().find(card => card.id === id)!;
const cards = (ids: string) => ids.split(" ").map(card);
const contract: BridgeContractState = { level: 1, strain: "NT", label: "1 No Trump", declarer: "You", dummy: "Tutor", target: 7, vulnerability: "None" };

test("guided auctions compare visible HCP and shape against the selected opening agreement", () => {
  const position = { playerHand: cards("AS 8S 3S KH 8H 2H AD JD 4D JC 9C 6C 2C"),
    calls: [] as BridgeAuctionCall[], dealer: "You" as const, system: "acol-foundation" as const };
  const acol = bridgeLearningAuction(position, "1NT");
  expect(acol).toMatchObject({ points: 13, balanced: true, legal: true, suggested: "1NT",
    shape: { S: 3, H: 3, D: 3, C: 4 }, notrump: { low: 12, high: 14, pointsFit: true, shapeFit: true } });
  expect(bridgeAuctionGuidance(position, "1NT").explanation).toContain("fit the 12-14 opening range");
  expect(bridgeAuctionGuidance(position, "1NT").result).toContain("13 high-card points (A=4, K=3, Q=2, J=1)");
  expect(bridgeAuctionGuidance(position, "1NT").rule).toContain("six plus its level");
  const american = { ...position, system: "standard-american" as const };
  expect(bridgeLearningAuction(american, "1NT").notrump?.pointsFit).toBe(false);
  expect(bridgeAuctionGuidance(american, "1NT").explanation).toContain("do not fit the 15-17 opening range");
  expect(bridgeAuctionGuidance(american, "1NT").explanation).toContain("not automatically a rules error");
  expect(bridgeAuctionGuidance(american, "1H").explanation).toContain("3 cards in that major");
  expect(bridgeLearningAuction(position, "1H").major?.minimum).toBe(4);
  expect(bridgeLearningAuction(american, "1H").major?.minimum).toBe(5);
  expect(bridgeLearningAuction(position, "Double").legal).toBe(false);
  const unbalanced = { ...position, playerHand: cards("AS KS QS JS 10S 9S 8S 7S AH KH QH AD KD") };
  expect(bridgeAuctionGuidance(unbalanced, "1NT").explanation).toContain("not balanced");
});

test("responses, rebids and transfers retain their own meanings rather than opening ranges", () => {
  const hand = cards("AS 8S 3S KH 8H 2H AD JD 4D JC 9C 6C 2C");
  const response = { playerHand: hand, dealer: "Tutor" as const, system: "acol-foundation" as const,
    calls: [{ seat: "Tutor", call: "1NT" }, { seat: "Right", call: "Pass" }] as BridgeAuctionCall[] };
  expect(bridgeLearningAuction(response, "2NT").notrump).toBeUndefined();
  expect(bridgeAuctionGuidance(response, "2NT").explanation).toMatch(/invit/i);
  expect(bridgeAuctionGuidance(response, "2NT").explanation).not.toContain("opening range");
  const rebid = { ...response, dealer: "You" as const, calls: [
    { seat: "You", call: "1C" }, { seat: "Left", call: "Pass" },
    { seat: "Tutor", call: "1H" }, { seat: "Right", call: "Pass" }] as BridgeAuctionCall[] };
  expect(bridgeAuctionGuidance(rebid, "1NT").explanation).toContain("15-16");
  expect(bridgeAuctionGuidance(rebid, "1NT").explanation).not.toContain("12-14 opening range");
  expect(bridgeAuctionGuidance(rebid, "1NT").lastCall).toContain("Your last call was 1 Clubs");
  const transfer = bridgeAuctionGuidance({ ...response, system: "standard-american" }, "2D");
  expect(transfer.explanation).toMatch(/transfer/i);
  expect(transfer.explanation).not.toContain("cards in that major");
});

test("North dummy selection uses North's cards and seat, never South's hand", () => {
  const hand = { ...createBridgeSession(18).fullHand, bridgeContract: contract, currentPlayer: "Tutor" as const,
    currentTrick: [{ seat: "Left" as const, card: card("KC") }],
    playerHand: cards("AD 2D"), legalCardIds: [], dummyHand: cards("AC 2C"), dummyLegalCardIds: ["AC", "2C"] };
  const position = bridgeLearningPosition(hand);
  const choice = bridgeLearningSelection(position, "AC")!;
  expect(choice.winner.seat).toBe("Tutor");
  expect(choice.winner.card.id).toBe("AC");
  expect(bridgeLearningSelection(position, "AD")).toBeNull();
  expect(bridgeGuidance(position, "AC").tip).toContain("North dummy, not the other hand");
  expect(bridgeGuidance(position, "AC").tip).toContain("Players still to act may change the winner");
  const changed = { ...hand, hands: [[], [], [], []], id: "hidden-deal" };
  expect(bridgeGuidance(bridgeLearningPosition(changed), "AC")).toEqual(bridgeGuidance(position, "AC"));
});

test("last-seat trumping, overtaking and defensive targets use the actual role and exposed trick", () => {
  const hand = { ...createBridgeSession(18).fullHand,
    bridgeContract: { ...contract, strain: "H" as const, declarer: "Right" as const, dummy: "Left" as const },
    currentPlayer: "You" as const, currentTrick: [
      { seat: "Left" as const, card: card("KC") }, { seat: "Tutor" as const, card: card("3C") },
      { seat: "Right" as const, card: card("AC") }], playerHand: cards("2H"), legalCardIds: ["2H"] };
  const position = bridgeLearningPosition(hand);
  expect(bridgeLearningSelection(position, "2H")).toMatchObject({ last: true, trumped: true, winner: { seat: "You" } });
  const guidance = bridgeGuidance(position, "2H");
  expect(guidance.rule).toContain("South (defender)");
  expect(guidance.tip).toContain("wins with trump");
  expect(guidance.tip).toContain("Defense needs 7 more tricks");
  expect(guidance.tip).not.toContain("Players still to act");
  expect(bridgeLearningSelection(position, "unknown")).toBeNull();
});

test("role guidance explicitly distinguishes declaring, defending and South-dummy practice", () => {
  expect(bridgeControlSummary(contract)).toContain("Choose from South");
  expect(bridgeControlSummary({ ...contract, declarer: "Tutor", dummy: "You" })).toContain("you take over North's declarer decisions");
  expect(bridgeControlSummary({ ...contract, declarer: "Tutor", dummy: "You" })).toContain("At a club");
  expect(bridgeControlSummary({ ...contract, declarer: "Left", dummy: "Right" })).toContain("only South");
});

test("trick review names both controlled cards and recommends a related registered lesson without grading play", () => {
  const trick: CompletedHandTrick = { cards: [
    { seat: "Left", card: card("KC") }, { seat: "Tutor", card: card("AC") },
    { seat: "Right", card: card("3C") }, { seat: "You", card: card("2C") }],
  winner: "Tutor", winnerIndex: 1, penalty: 0, outcome: "won_clean_trick" };
  const review = bridgeGuidedReview([trick], contract)!;
  expect(review.choice).toContain("North dummy followed suit with A♣");
  expect(review.choice).toContain("South followed suit with 2♣");
  expect(review.choice).toContain("need not win it with South personally");
  expect(bridgeLearningRecommendation([], { ...contract, declarer: "Right", dummy: "Left" })).toBe("defense");
  expect(bridgeLearningRecommendation([], { ...contract, declarer: "Tutor", dummy: "You" })).toBe("declarer");
  expect(bridgeLearningRecommendation([])).toBe("bidding");
  for (const system of ["barbu-natural", "acol-foundation", "standard-american"] as const) {
    for (const current of [undefined, contract, { ...contract, declarer: "Tutor" as Seat, dummy: "You" as Seat },
      { ...contract, declarer: "Right" as Seat, dummy: "Left" as Seat }]) {
      const recommendation = guidedLessonRecommendation(bridgeDefinitionFor(system).learnSteps,
        bridgeGuidedRecommendation([trick], current), () => {});
      expect(recommendation).toBeDefined();
    }
  }
});
