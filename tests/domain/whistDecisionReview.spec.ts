import { expect, test } from "@playwright/test";
import { standardDeck } from "../../src/domain/deck";
import { legalCards, trickWinner } from "../../src/domain/trickTakingRules";
import { createWhistSession, transitionWhistSession } from "../../src/domain/whistSession";
import { whistLearningPosition, type WhistLearningPosition } from "../../src/domain/whistLearning";
import { whistCompletedDecisions, whistDecisionMoment, whistDecisionReview, whistPreferredDecision } from "../../src/domain/whistDecisionReview";
import { whistDecisionCopy, whistGuidedRecommendation } from "../../src/features/whist/whistGuidance";
import { whistDef } from "../../src/games/whist";
import { saveWhistSession, restoreWhistSession, normalizeWhistSave } from "../../src/persistence/whistSave";
import { whistLearningSteps } from "../../src/lessons/whist/learning";
import type { CompletedHandTrick, Seat } from "../../src/domain/types";

const card = (id: string) => standardDeck().find(card => card.id === id)!;
const scores = { playerSide: 0, opponentSide: 0 };
function position(hand: string, table: string, trump: WhistLearningPosition["trump"] = "H"): WhistLearningPosition {
  const playerHand = hand.split(" ").map(card);
  const before = table ? table.split(" ").map(card) : [];
  const seats: Seat[] = ["Left", "Tutor", "Right"];
  return { playerHand, currentTrick: before.map((card, i) => ({ card, seat: seats[3 - before.length + i] })),
    legalCardIds: legalCards(playerHand, before[0]?.suit).map(card => card.id), completedTricks: [], trump };
}

test("Whist decision feedback distinguishes alternatives from the trick outcome", () => {
  const last = position("3D QD AD 9H", "7D 4D JD");
  expect(whistDecisionMoment(last, "3D", scores)).toMatchObject({ kind: "missed-win", alternative: { id: "QD" } });
  expect(whistDecisionMoment(last, "AD", scores)).toMatchObject({ kind: "cheaper-win", alternative: { id: "QD" } });
  expect(whistDecisionMoment(last, "9H", scores)).toBeUndefined();
  expect(whistDecisionMoment(position("3D 9H", "7D 4D JD"), "3D", scores)).toBeUndefined();
  expect(whistDecisionMoment(position("3D AD", "JD"), "3D", scores)).toBeUndefined();
  const partner = position("3D AD 9H", "7D KD JD");
  expect(whistDecisionMoment(partner, "AD", scores)).toMatchObject({ kind: "overtook-partner", alternative: { id: "3D" } });
  expect(whistDecisionMoment(partner, "3D", scores)).toMatchObject({ kind: "preserved-partner", alternative: { id: "AD" } });
  const discard = position("AS 2C 4H", "7D AD JD");
  expect(whistDecisionMoment(discard, "AS", scores)).toMatchObject({ kind: "discarded-master", alternative: { id: "2C" } });
  expect(whistDecisionMoment(discard, "4H", scores)).toMatchObject({ kind: "overtook-partner" });
  expect(whistDecisionMoment(position("AH 4H 2C", ""), "AH", scores)).toMatchObject({ kind: "trump-lead", outsideTrumps: 11, higherOutside: false });
  expect(whistDecisionMoment(position("AS 4H 2C", ""), "AS", scores)).toMatchObject({ kind: "master-lead", outsideTrumps: 12 });
});

test("Whist score pressure uses the score before the deal, not the settled total", () => {
  const last = position("3D QD", "7D 4D JD");
  last.completedTricks = Array.from({ length: 11 }, (_, i) => ({ winner: i < 8 ? "Tutor" : "Right", winnerIndex: i < 8 ? 0 : 1,
    cards: [], penalty: 1, outcome: "won_clean_trick" } satisfies CompletedHandTrick));
  const before = { playerSide: 2, opponentSide: 1 };
  const missed = whistDecisionMoment(last, "3D", before)!;
  expect(missed).toMatchObject({ kind: "score-pressure", alternative: { id: "QD" }, score: { actual: { playerSide: 4, opponentSide: 1 }, alternative: { playerSide: 5, opponentSide: 1 } } });
  expect(whistDecisionMoment(last, "QD", before)).toMatchObject({ kind: "score-pressure", score: { actual: { playerSide: 5, opponentSide: 1 } } });
  expect(whistDecisionCopy(missed).summary).toContain("remaining tricks still had to be played");
  expect(whistDecisionCopy(missed).action).toBe("game-pressure");
});

test("completed Whist decisions reproduce visible live positions without replaying opponents or modifying a saved game", () => {
  const kinds = new Set<string>();
  for (let seed = 0; seed < 32; seed++) {
    let session = { ...createWhistSession(seed, "rubber"), scores: { playerSide: 4, opponentSide: 4 } };
    const live = [];
    expect(whistCompletedDecisions(session)).toEqual([]);
    for (let i = 0; i < 13; i++) {
      const position = whistLearningPosition(session.fullHand);
      const chosen = position.legalCardIds[seed % position.legalCardIds.length];
      const moment = whistDecisionMoment(position, chosen, session.scores);
      session = transitionWhistSession(session, { type: "play-card", cardId: chosen });
      if (moment) live.push({ ...moment, cards: session.fullHand.completedTricks.at(-1)!.cards });
      session = transitionWhistSession(session, { type: "next-trick" });
    }
    const before = JSON.stringify(session);
    const decisions = whistCompletedDecisions(session);
    expect(decisions).toEqual(live);
    const preferred = whistPreferredDecision(decisions);
    const review = whistDecisionReview(decisions);
    expect(review.length).toBeLessThanOrEqual(3);
    if (preferred) expect(review).toContainEqual(preferred);
    for (const moment of decisions) {
      kinds.add(moment.kind);
      expect(moment.cards).toEqual(session.fullHand.completedTricks[moment.number - 1].cards);
      if (moment.alternative && moment.kind !== "preserved-partner") {
        const winner = trickWinner([...moment.cards.slice(0, 3), { seat: "You", card: moment.alternative }], whistLearningPosition(session.fullHand).trump);
        expect(["You", "Tutor"]).toContain(winner?.seat);
      }
      const action = whistDecisionCopy(moment).action;
      expect(whistDef.learnSteps.some(step => step.action === action)).toBe(true);
    }
    const suggestion = whistGuidedRecommendation(session.fullHand.completedTricks, whistLearningPosition(session.fullHand).trump, undefined, decisions);
    expect(whistLearningSteps(suggestion.action as Parameters<typeof whistLearningSteps>[0]).length).toBeGreaterThan(0);
    const saved = saveWhistSession(session, "2026-12-02");
    expect(whistCompletedDecisions(restoreWhistSession(normalizeWhistSave(saved)!))).toEqual(decisions);
    expect(JSON.stringify(session)).toBe(before);
  }
  expect([...kinds]).toEqual(expect.arrayContaining(["missed-win", "cheaper-win", "overtook-partner", "master-lead", "trump-lead", "score-pressure"]));
});
