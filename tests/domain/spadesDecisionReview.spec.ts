import { expect, test } from "@playwright/test";
import { standardDeck } from "../../src/domain/deck";
import { spadesDecisionMoment, spadesCompletedReview, spadesReviewMoments } from "../../src/domain/spadesDecisionReview";
import { spadesLearningPosition, type SpadesLearningPosition } from "../../src/domain/spadesLearning";
import { spadesBidEstimate } from "../../src/domain/spadesBidding";
import { legalSpadesCards } from "../../src/domain/spadesRules";
import { createSpadesSession, transitionSpadesSession } from "../../src/domain/spadesSession";
import { normalizeSpadesSave, restoreSpadesSession, saveSpadesSession } from "../../src/persistence/spadesSave";
import { spadesDecisionCopy, spadesHandRecommendation } from "../../src/features/spades/spadesGuidance";
import { spadesDef } from "../../src/games/spades";
import type { CompletedHandTrick, Seat } from "../../src/domain/types";

const card = (id: string) => standardDeck().find(card => card.id === id)!;
const bags = { playerSide: 0, opponentSide: 0 };
const history = (winners: Seat[]): CompletedHandTrick[] => winners.map(winner => ({ winner, winnerIndex: ["Tutor", "Right", "You", "Left"].indexOf(winner), cards: [], penalty: 0, outcome: "won_clean_trick" }));
function position(hand: string, table: string): SpadesLearningPosition {
  const playerHand = hand.split(" ").map(card), before = table ? table.split(" ").map(card) : [];
  return { playerHand, currentTrick: before.map((card, i) => ({ card, seat: (["Left", "Tutor", "Right"] as const)[3 - before.length + i] })),
    completedTricks: [], bids: { You: 3, Tutor: 3, Left: 3, Right: 4 }, playStarted: true,
    legalCardIds: legalSpadesCards(playerHand, before[0]?.suit, true).map(card => card.id) };
}

test("Spades decision review separates personal nil, partner cover, opposing nil and forced play", () => {
  const last = position("2D AD 5S", "7D KD JD");
  const nil = { ...last, bids: { ...last.bids, You: 0 } };
  const broken = spadesDecisionMoment(nil, "AD", bags)!;
  expect(broken).toMatchObject({ kind: "nil", actual: { nilBroken: "You", own: { won: 0, extra: 1 } }, alternative: { id: "2D" }, alternativeOutcome: { winner: "Tutor", own: { won: 1 } } });
  expect(spadesDecisionCopy(broken).summary).toContain("kept it intact on this trick");
  expect(spadesDecisionMoment(nil, "2D", bags)).toMatchObject({ kind: "nil", alternativeOutcome: { nilBroken: "You" } });
  expect(spadesDecisionMoment({ ...nil, legalCardIds: ["AD"] }, "AD", bags)).toBeUndefined();
  expect(spadesDecisionMoment(nil, "5S", bags)).toBeUndefined();
  expect(spadesDecisionMoment({ ...nil, currentTrick: last.currentTrick.slice(0, 2) }, "AD", bags)).toBeUndefined();
  const cover = { ...last, bids: { ...last.bids, Tutor: 0 } };
  expect(spadesDecisionMoment(cover, "2D", bags)).toMatchObject({ kind: "cover-nil", actual: { nilBroken: "Tutor" }, alternativeOutcome: { winner: "You" } });
  expect(spadesDecisionMoment({ ...cover, bids: { ...cover.bids, You: 0 } }, "2D", bags)?.kind).toBe("nil");
  const attack = { ...position("2D AD", "7D JD KD"), bids: { ...last.bids, Right: 0 } };
  expect(spadesDecisionMoment(attack, "AD", bags)).toMatchObject({ kind: "attack-nil", alternativeOutcome: { nilBroken: "Right" } });
  expect(spadesDecisionCopy(spadesDecisionMoment(attack, "AD", bags)!).summary).toContain("trade-off");
  const failed = { ...nil, completedTricks: history(["You"]) };
  expect(spadesDecisionMoment(failed, "AD", bags)).toMatchObject({ kind: "contract", actual: { own: { won: 0, nilTricks: 2 } }, alternativeOutcome: { own: { won: 1 } } });
});

test("Spades compares book progress, tenth bags, setting opponents and trump preservation", () => {
  const last = position("2D AD", "7D JD KD");
  expect(spadesDecisionMoment(last, "2D", bags)).toMatchObject({ kind: "contract", alternativeOutcome: { own: { won: 1 } } });
  const covered = { ...last, bids: { ...last.bids, Left: 2, Right: 3 }, completedTricks: history(Array(6).fill("Tutor")) };
  expect(spadesDecisionMoment(covered, "AD", bags)).toMatchObject({ kind: "bags", actual: { own: { extra: 1 } }, alternativeOutcome: { own: { extra: 0 } } });
  const penalty = spadesDecisionMoment(covered, "AD", { playerSide: 9, opponentSide: 0 })!;
  expect(penalty).toMatchObject({ kind: "match-plan", actual: { bagPenalty: 100 }, alternativeOutcome: { bagPenalty: 0 } });
  const set = { ...covered, bids: last.bids, completedTricks: history([...Array(6).fill("Tutor"), ...Array(5).fill("Right")]) };
  const tradeoff = spadesDecisionMoment(set, "AD", { playerSide: 9, opponentSide: 0 })!;
  expect(tradeoff).toMatchObject({ kind: "match-plan", actual: { opponentsSet: true, bagPenalty: 100 }, alternativeOutcome: { opponentsSet: false, bagPenalty: 0 } });
  expect(spadesDecisionCopy(tradeoff).summary).toContain("100-point bag penalty");
  expect(spadesDecisionCopy(tradeoff).summary).toContain("too few tricks");
  const saveTrump = position("5S 2C", "7D KD JD");
  expect(spadesDecisionMoment(saveTrump, "5S", bags)).toMatchObject({ kind: "save-trump", alternative: { id: "2C" } });
  expect(spadesDecisionMoment(saveTrump, "2C", bags)).toMatchObject({ kind: "save-trump", alternative: { id: "5S" } });
  expect(spadesDecisionMoment(position("QD AD", "7D 4D JD"), "AD", bags)).toMatchObject({ kind: "cheaper-win", alternative: { id: "QD" } });
  expect(spadesDecisionMoment(position("AS 5S 2C", ""), "AS", bags)).toMatchObject({ kind: "counting", outsideTrumps: 11 });
});

test("Spades review reconstructs real decision-time cards, locked bids and carried bags across saved hands", () => {
  const kinds = new Set<string>();
  for (let seed = 0; seed < 64; seed++) {
    let session = { ...createSpadesSession(seed), bags: { playerSide: seed % 10, opponentSide: (seed + 3) % 10 } };
    const original = session.fullHand.playerHand;
    expect(spadesCompletedReview(session)).toBeUndefined();
    if (seed % 3 === 0) session = transitionSpadesSession(session, { type: "set-bid", bid: 0 });
    session = transitionSpadesSession(session, { type: "start-play" });
    const live = [];
    for (let i = 0; i < 13; i++) {
      const position = spadesLearningPosition(session);
      const choice = position.legalCardIds[seed % position.legalCardIds.length];
      const moment = spadesDecisionMoment(position, choice, session.bags);
      session = transitionSpadesSession(session, { type: "play-card", cardId: choice });
      if (moment) live.push({ ...moment, cards: session.fullHand.completedTricks.at(-1)!.cards });
      session = transitionSpadesSession(session, { type: "next-trick" });
    }
    const snapshot = JSON.stringify(session), review = spadesCompletedReview(session)!;
    expect(review.moments).toEqual(live);
    expect(review.bid.estimate).toEqual(spadesBidEstimate(original));
    expect(review.bid.chosen).toBe(session.bids.You);
    expect(review.bid.hand.map(card => card.id).sort()).toEqual(original.map(card => card.id).sort());
    expect(spadesReviewMoments(review.moments).cards.length).toBeLessThanOrEqual(2);
    for (const moment of review.moments) {
      kinds.add(moment.kind);
      expect(spadesDef.learnSteps.some(step => step.action === spadesDecisionCopy(moment).action)).toBe(true);
    }
    expect(spadesDef.learnSteps.some(step => step.action === spadesHandRecommendation(session.fullHand.completedTricks, session.bids, review).action)).toBe(true);
    expect(spadesCompletedReview(restoreSpadesSession(normalizeSpadesSave(saveSpadesSession(session, "now"))!))).toEqual(review);
    expect(JSON.stringify(session)).toBe(snapshot);
  }
  expect([...kinds]).toEqual(expect.arrayContaining(["nil", "contract", "bags", "counting", "match-plan"]));
});
