import { expect, test } from "@playwright/test";
import { bridgeCardDecision, bridgeCompletedReview, bridgeReviewMoments } from "../../src/domain/bridgeDecisionReview";
import { bridgeLearningAuction, bridgeLearningPosition } from "../../src/domain/bridgeLearning";
import { bridgeAuctionStatus, normalizeBridgeCall } from "../../src/domain/bridgeAuction";
import { createBridgeSession, transitionBridgeSession } from "../../src/domain/bridgeSession";
import { trickTakingSeats } from "../../src/domain/trickTakingScore";
import { bridgeBoardRecommendation } from "../../src/features/bridge/bridgeGuidance";
import { bridgeDefinitionFor } from "../../src/games/bridge";
import { normalizeBridgeSave, restoreBridgeSession, saveBridgeSession } from "../../src/persistence/bridgeSave";
import { standardDeck } from "../../src/domain/deck";
import type { BridgeContractState } from "../../src/domain/types";

const card = (id: string) => standardDeck().find(card => card.id === id)!;
const cards = (ids: string) => ids.split(" ").map(card);
const contract: BridgeContractState = { level: 1, strain: "NT", label: "1 No Trump", declarer: "You", dummy: "Tutor", target: 7, vulnerability: "None" };

test("Bridge compares proven last-seat alternatives from the controlled hand only", () => {
  const position = bridgeLearningPosition({ ...createBridgeSession(1).fullHand, bridgeContract: contract,
    currentPlayer: "Tutor", currentTrick: [{ seat: "Right", card: card("7C") }, { seat: "You", card: card("4C") }, { seat: "Left", card: card("JC") }],
    playerHand: cards("AS 3D"), dummyHand: cards("2C QC AC"), dummyLegalCardIds: ["2C", "QC", "AC"] });
  expect(bridgeCardDecision(position, "2C")).toMatchObject({ kind: "missed-win", seat: "Tutor", alternative: { id: "QC" } });
  expect(bridgeCardDecision(position, "AC")).toMatchObject({ kind: "cheaper-win", seat: "Tutor", alternative: { id: "QC" } });
  expect(bridgeCardDecision(position, "AS")).toBeUndefined();
  expect(bridgeCardDecision({ ...position, contract: { ...contract, declarer: "Tutor", dummy: "You" }, declarerHand: position.activeHand, dummyHand: position.playerHand }, "AC")).toMatchObject({ kind: "cheaper-win", seat: "Tutor" });
  expect(bridgeCardDecision({ ...position, currentTrick: position.currentTrick.slice(0, 2) }, "2C")).toBeUndefined();
  const leading = { ...position, currentPlayer: "You" as const, currentTrick: [], playerHand: cards("2C 3D"), activeHand: cards("2C 3D"),
    dummyHand: cards("AC AS"), legalCardIds: ["2C", "3D"] };
  expect(bridgeCardDecision(leading, "2C")).toMatchObject({ kind: "entry", entry: { id: "AC" } });
  expect(bridgeCardDecision({ ...leading, dummyHand: undefined }, "2C")).toBeUndefined();
});

test("Bridge completed review matches live auction and card observations across agreements and roles", () => {
  const roles = new Set<string>(), kinds = new Set<string>();
  let passed = 0, different = 0;
  for (const system of ["barbu-natural", "acol-foundation", "standard-american"] as const) for (let seed = 1; seed <= 36; seed++) {
    let session = createBridgeSession(seed, 1 + seed % 4, system);
    const dealer = session.fullHand.bridgeDealer!;
    const calls = [];
    expect(bridgeCompletedReview(session)).toEqual({ auction: [], cards: [] });
    for (let i = 0; i < 60 && !bridgeAuctionStatus(session.auctionCalls, trickTakingSeats.indexOf(dealer)).complete; i++) {
      const selected = seed % 5 === 0 ? "Pass" : session.selectedCall;
      session = transitionBridgeSession(session, { type: "select-call", call: selected });
      const facts = bridgeLearningAuction({ playerHand: session.fullHand.playerHand, calls: session.auctionCalls, dealer, system }, selected);
      calls.push({ number: session.auctionCalls.length + 1, call: selected, suggested: facts.suggested, points: facts.points, shape: facts.shape });
      session = transitionBridgeSession(session, { type: "make-call" });
    }
    const status = bridgeAuctionStatus(session.auctionCalls, trickTakingSeats.indexOf(dealer));
    expect(status.complete).toBe(true);
    const live = [];
    if (status.passedOut) passed++;
    else {
      session = transitionBridgeSession(session, { type: "start-play" });
      roles.add(session.fullHand.bridgeContract!.declarer);
      for (let i = 0; i < 26 && session.fullHand.status !== "complete"; i++) {
        const position = bridgeLearningPosition(session.fullHand);
        const chosen = position.legalCardIds[seed % position.legalCardIds.length];
        const moment = bridgeCardDecision(position, chosen);
        session = transitionBridgeSession(session, { type: "play-card", cardId: chosen });
        if (moment) live.push(moment);
        session = transitionBridgeSession(session, { type: "next-trick" });
      }
      expect(session.fullHand.status).toBe("complete");
    }
    const snapshot = JSON.stringify(session), review = bridgeCompletedReview(session);
    expect(review.auction.map(({ number, call, suggested, points, shape }) => ({ number, call, suggested, points, shape }))).toEqual(calls);
    expect(review.cards).toEqual(live.map(moment => ({ ...moment, cards: session.fullHand.completedTricks[moment.number - 1].cards })));
    different += review.auction.filter(moment => moment.call !== moment.suggested).length;
    for (const moment of review.cards) {
      kinds.add(moment.kind);
      expect(moment.seat === "You" || ["You", "Tutor"].includes(session.fullHand.bridgeContract!.declarer) && moment.seat === "Tutor").toBe(true);
    }
    const chosen = bridgeReviewMoments(review);
    expect(chosen.cards.length).toBeLessThanOrEqual(2);
    expect(bridgeDefinitionFor(system).learnSteps.some(step => step.action === bridgeBoardRecommendation(session, review).action)).toBe(true);
    expect(bridgeCompletedReview(restoreBridgeSession(normalizeBridgeSave(saveBridgeSession(session, "now"))!))).toEqual(review);
    expect(JSON.stringify(session)).toBe(snapshot);
    expect(review.auction.every(moment => normalizeBridgeCall(session.auctionCalls[moment.number - 1].call) === moment.call)).toBe(true);
  }
  expect(roles.size).toBe(4);
  expect(passed).toBeGreaterThan(0);
  expect(different).toBeGreaterThan(0);
  expect([...kinds]).toEqual(expect.arrayContaining(["missed-win", "cheaper-win", "trump-lead", "entry", "target"]));
});
