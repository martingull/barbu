import { expect, test } from "@playwright/test";
import { beloteDecisionMoment, beloteCompletedDecisions } from "../../src/domain/beloteDecisionReview";
import { euchreDecisionMoment, euchreCompletedDecisions } from "../../src/domain/euchreDecisionReview";
import { beloteCards, beloteLearningSteps } from "../../src/lessons/belote/exercises";
import { euchreCards, euchreLearningSteps } from "../../src/lessons/euchre/exercises";
import { beloteTrickWinner, legalBeloteCards, beloteSide } from "../../src/domain/beloteRules";
import { euchreTrickWinner, legalEuchreCards, euchreSide } from "../../src/domain/euchreRules";
import { createBeloteSession, transitionBeloteSession, belotePosition } from "../../src/domain/beloteSession";
import { createEuchreSession, transitionEuchreSession, euchrePosition } from "../../src/domain/euchreSession";
import { chooseBeloteAction } from "../../src/domain/belotePolicy";
import { chooseEuchreAction } from "../../src/domain/euchrePolicy";
import { beloteDecisionCopy } from "../../src/features/belote/beloteGuidance";
import { euchreDecisionCopy } from "../../src/features/euchre/euchreGuidance";
import { beloteDef } from "../../src/games/belote";
import { euchreDef } from "../../src/games/euchre";

test("Belote compares only legal last-seat winners and captured card points", () => {
  const win = beloteLearningSteps("win-enough")[0].question;
  if (win.kind !== "play") throw Error("Expected play");
  const moment = beloteDecisionMoment(win.hand, win.trick, win.trump, "AC", 2)!;
  expect(moment).toMatchObject({ kind: "win-enough", actual: { winner: 2 }, alternative: { card: { id: "10C" }, winner: 2 } });
  expect(beloteDecisionMoment(win.hand, win.trick.slice(0, 2), win.trump, "AC", 2)).toBeUndefined();
  const lose = beloteLearningSteps("protect-points")[0].question;
  if (lose.kind !== "play") throw Error("Expected play");
  expect(beloteDecisionMoment(lose.hand, lose.trick, lose.trump, "10C", 3)).toMatchObject({
    kind: "protect-points", actual: { winner: 1, points: 21 }, alternative: { card: { id: "8C" }, points: 11 }
  });
  const partner = beloteCards("AC 7D JH"), prefix = beloteCards("7S AS 8S").map((card, i) => ({ card, seat: ([1,0,3] as const)[i] }));
  expect(beloteDecisionMoment(partner, prefix, "H", "JH", 3)).toMatchObject({ kind: "partner", alternative: { winner: 0 } });
});

test("Euchre compares effective-suit winners and handles lone hands without inventing a missing seat", () => {
  const q = euchreLearningSteps("win-enough")[1], contract = { maker: 2 as const, trump: q.trump, alone: false };
  expect(euchreDecisionMoment(q.hand, q.trick!, contract, null, "JH", 2, 1)).toMatchObject({ kind: "win-enough", alternative: { card: { id: "AH" }, winner: 2 } });
  expect(euchreDecisionMoment(q.hand, q.trick!.slice(0,2), contract, null, "JH", 2, 1)).toBeUndefined();
  expect(euchreDecisionMoment(q.hand, q.trick!.slice(0,2), { ...contract, alone: true }, 2, "JH", 2, 1)).toBeUndefined();
  const table = euchreCards("QC KC").map((card,i) => ({ card, seat: ([3,1] as const)[i] }));
  expect(euchreDecisionMoment(euchreCards("9C AC 9H"), table, { ...contract, alone: true }, 0, "9C", 4, 2)).toMatchObject({ kind: "score", alternative: { card: { id: "AC" }, winner: 2 } });
});

test("completed Belote and Euchre reviews reproduce live legal comparisons without changing sessions", () => {
  let seenBelote = 0, seenEuchre = 0;
  for (let seed = 0; seed < 64; seed++) {
    let belote = createBeloteSession(seed), euchre = createEuchreSession(seed);
    while (!["complete", "passed_out"].includes(belote.hand.phase)) {
      const hand = belote.hand;
      const action = hand.phase === "review" ? { type: "next-trick" as const } : chooseBeloteAction(belotePosition(hand, hand.turn));
      const risky = hand.phase === "playing" && hand.turn === 2 && hand.contract && legalBeloteCards(hand.hands[2], hand.currentTrick, hand.contract.trump, 2)
        .find(card => beloteDecisionMoment(hand.hands[2], hand.currentTrick, hand.contract!.trump, card.id, hand.completedTricks.length + 1));
      belote = transitionBeloteSession(belote, risky ? { type: "play-card", cardId: risky.id } : action);
    }
    while (!["complete", "passed_out"].includes(euchre.hand.phase)) {
      const hand = euchre.hand;
      const action = hand.phase === "review" ? { type: "next-trick" as const } : chooseEuchreAction(euchrePosition(hand, hand.turn));
      const risky = hand.phase === "playing" && hand.turn === 2 && hand.contract && legalEuchreCards(hand.hands[2], hand.currentTrick, hand.contract.trump)
        .find(card => euchreDecisionMoment(hand.hands[2], hand.currentTrick, hand.contract!, hand.inactiveSeat, card.id, hand.completedTricks.length + 1,
          hand.completedTricks.filter(trick => euchreSide(trick.winner) === euchreSide(hand.contract!.maker)).length));
      euchre = transitionEuchreSession(euchre, risky ? { type: "play-card", cardId: risky.id } : action);
    }
    const before = JSON.stringify([belote, euchre]), bm = beloteCompletedDecisions(belote), em = euchreCompletedDecisions(euchre);
    seenBelote += bm.length; seenEuchre += em.length;
    for (const moment of bm) {
      const hand = belote.hand, trick = hand.completedTricks[moment.number - 1], trump = hand.contract!.trump;
      const own = hand.completedTricks.slice(moment.number - 1).map(t => t.cards.find(play => play.seat === 2)!.card);
      expect(legalBeloteCards(own, trick.cards.slice(0,-1), trump, 2)).toContainEqual(moment.alternative.card);
      expect(beloteTrickWinner(trick.cards, trump)).toBe(moment.actual.winner);
      expect(beloteDef.learnSteps.some(step => step.action === beloteDecisionCopy(moment).action)).toBe(true);
      if (moment.kind === "protect-points") expect(beloteSide(moment.alternative.winner)).toBe(1);
    }
    for (const moment of em) {
      const hand = euchre.hand, trick = hand.completedTricks[moment.number - 1], trump = hand.contract!.trump;
      const own = hand.completedTricks.slice(moment.number - 1).map(t => t.cards.find(play => play.seat === 2)!.card);
      expect(legalEuchreCards(own, trick.cards.slice(0,-1), trump)).toContainEqual(moment.alternative.card);
      expect(euchreTrickWinner(trick.cards, trump)).toBe(moment.actual.winner);
      expect(euchreDef.learnSteps.some(step => step.action === euchreDecisionCopy(moment).action)).toBe(true);
    }
    expect(JSON.stringify([belote, euchre])).toBe(before);
  }
  expect(seenBelote).toBeGreaterThan(0);
  expect(seenEuchre).toBeGreaterThan(0);
});
