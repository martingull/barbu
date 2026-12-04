import { test, expect } from "@playwright/test";
import { get } from "svelte/store";
import { createWhistSession, transitionWhistSession, whistSessionSettlement } from "../../src/domain/whistSession";
import { createWhistGuidedSession, transitionWhistGuidedSession } from "../../src/domain/whistGuidedSession";
import { whistLearningPosition, whistLearningScore, whistLearningRecap, whistLearningTrick, whistMissedLastSeatWin, type WhistLearningPosition } from "../../src/domain/whistLearning";
import { whistGuidance, whistGuidedRecommendation, whistGuidedReview } from "../../src/features/whist/whistGuidance";
import { whistGuidedFollowUpAction, whistGuidedFollowUpStep, whistLearningSteps } from "../../src/lessons/whist/learning";
import { drillDecision, drillTableCards } from "../../src/lessons/drillDecision";
import { legalCards, trickWinner } from "../../src/domain/trickTakingRules";
import { standardDeck } from "../../src/domain/deck";
import type { Card, CompletedHandTrick, Suit } from "../../src/domain/types";
import { createGuidedHandFeature, guidedLessonRecommendation } from "../../src/features/guidedHandFeature";
import { whistCourses } from "../../src/lessons/whist/courses";
import { whistDef } from "../../src/games/whist";
import { drillDecisionReview } from "../../src/lessons/decisionReview";

const card = (id: string): Card => standardDeck().find(card => card.id === id)!;
const seats = ["Tutor", "Right", "You", "Left"];

test("Whist has six tactical topics with distinct bounded companions, legal play and factual breakdowns", () => {
  const ids: string[] = [];
  for (const topic of ["lead", "follow", "trump", "third", "return", "odd"] as const) {
    const steps = whistLearningSteps(topic);
    expect(steps.map(step => step.teaching?.stage)).toEqual(["worked", "supported", "independent"]);
    expect(steps[0].teaching?.guidance).toContain("Try ");
    expect(steps[2].teaching?.guidance).toBeUndefined();
    for (const step of steps) {
      expect(step.followUp?.teaching?.stage).toBe("reinforcement");
      expect(step.followUp?.followUp).toBeUndefined();
      expect(step.followUp?.trick.hand).not.toEqual(step.trick.hand);
      for (const example of [step, step.followUp!]) {
        ids.push(example.scenarioId!);
        const { hand, tableBeforeChoice, tableAfterChoice, legalCardIds } = example.trick;
        const cards = [...hand, ...tableBeforeChoice.map(play => play.card), ...tableAfterChoice.map(play => play.card)];
        expect(new Set(cards.map(card => card.id)).size).toBe(cards.length);
        expect(legalCards(hand, tableBeforeChoice[0]?.card.suit).map(card => card.id).sort()).toEqual([...legalCardIds].sort());
        expect(hand.some(card => drillDecision(example, card).result.clean)).toBe(true);
        const trump = (example as typeof example & { trump: Suit }).trump;
        expect(example.trick.beforeResult).toContain("trumps");
        for (const choice of hand) {
          const table = drillTableCards(example, choice);
          const rows = example.breakdownByCard![choice.id].rows;
          if (topic === "lead" || topic === "return" || !legalCardIds.includes(choice.id)) {
            expect(table).toEqual(tableBeforeChoice);
            expect(rows.some(row => row.label === "Winner")).toBe(false);
          } else {
            expect(table).toHaveLength(4);
            table.slice(1).forEach((play, i) => expect(seats.indexOf(play.seat)).toBe((seats.indexOf(table[i].seat) + 1) % 4));
            const winner = trickWinner(table, trump)!;
            expect(rows.find(row => row.label === "Winner")!.value).toContain(({ Tutor: "North", Right: "East", You: "South", Left: "West" } as const)[winner.seat]);
            if (topic === "odd") expect(rows.at(-1)!.value).toContain("points above six");
          }
        }
      }
    }
  }
  expect(ids).toHaveLength(36);
  expect(new Set(ids).size).toBe(36);
});

test("Whist foundations identify real winners, partnerships and next leaders without playing a fifth card", () => {
  const foundations = whistLearningSteps("object");
  expect(whistCourses[0].practiceTarget).toEqual({ kind: "practice", game: "whist", action: "object" });
  expect(whistDef.learnSteps.filter(step => step.kind !== "mini-hand").map(step => step.id)).toEqual(whistCourses.map(course => course.pathStepId));
  expect(whistDef.learnSteps.slice(6, 8).map(step => step.id)).toEqual(["whist-return-the-suit", "whist-odd-tricks"]);
  expect(foundations.map(step => step.teaching?.stage)).toEqual(["worked", "supported", "independent"]);
  expect(foundations[2].teaching?.guidance).toBeUndefined();
  const winners = new Set<string>();
  const ids = new Set<string>();
  for (const step of foundations) {
    expect(step.followUp?.followUp).toBeUndefined();
    expect(step.followUp?.teaching?.stage).toBe("reinforcement");
    for (const question of [step, step.followUp!]) {
      ids.add(question.scenarioId!);
      expect(question.choiceMode).toBe("identify");
      const { hand, tableBeforeChoice: table, tableAfterChoice, legalCardIds } = question.trick;
      expect(table).toHaveLength(4);
      expect(tableAfterChoice).toEqual([]);
      expect(new Set(table.map(play => play.card.id)).size).toBe(4);
      expect(hand).toEqual(table.map(play => play.card));
      expect(legalCardIds).toEqual(hand.map(card => card.id));
      const trump = question.breakdownByCard![hand[0].id].rows.find(row => row.label === "Trump")!.value;
      const suits: Record<string, Suit> = { Clubs: "C", Diamonds: "D", Hearts: "H", Spades: "S" };
      const suit = suits[trump];
      const winner = trickWinner(table, suit)!;
      winners.add(winner.seat);
      for (const choice of hand) {
        const decision = drillDecision(question, choice);
        expect(decision.result.clean).toBe(choice.id === winner.card.id);
        expect(decision.result.reason).toBe("trick_winner");
        expect(drillTableCards(question, choice)).toEqual(table);
        const review = drillDecisionReview(question, choice);
        expect(review.groups).toHaveLength(1);
        expect(review.groups[0].cards).toHaveLength(4);
        expect(review.breakdown!.rows.find(row => row.label === "Next lead")!.value)
          .toBe(({ Tutor: "North", Right: "East", You: "South", Left: "West" } as const)[winner.seat]);
        expect(review.breakdown!.rows.find(row => row.label === "Trick for")!.value)
          .toBe(winner.seat === "Tutor" || winner.seat === "You" ? "North + South" : "East + West");
      }
    }
  }
  expect(ids.size).toBe(6);
  expect(winners).toEqual(new Set(["Tutor", "Right", "You"]));
  const all = [...foundations, ...(["lead", "follow", "trump", "third", "return", "odd"] as const).flatMap(topic =>
    whistLearningSteps(topic))].flatMap(step => [step.scenarioId, step.followUp!.scenarioId]);
  expect(new Set(all).size).toBe(42);
});

test("guided Whist plays normal hands, reviews actual results and replays even after a game-winning hand", () => {
  let sawGameWin = false;
  const trumps = new Set<Suit>();
  for (let seed = 0; seed < 32; seed++) {
    const initial = createWhistSession(seed);
    const guided = createGuidedHandFeature(seed, {
      create: createWhistGuidedSession, transition: transitionWhistGuidedSession, replay: () => createWhistGuidedSession(seed)
    });
    const trump = whistLearningPosition(initial.fullHand).trump;
    trumps.add(trump);
    expect(trump).toBe(initial.fullHand.whistTurnedTrump!.suit);
    for (let i = 0; i < 13; i++) {
      const session = get(guided).session.session;
      const event = { type: "play-card" as const, cardId: session.fullHand.legalCardIds[0] };
      guided.dispatch(event);
      expect(get(guided).session.session).toEqual(transitionWhistSession(session, event));
      const reviewed = get(guided).session.session;
      const facts = whistLearningTrick(reviewed.fullHand.completedTricks.at(-1)!, trump)!;
      expect(facts.winner.seat).toBe(reviewed.fullHand.completedTricks.at(-1)!.winner);
      expect(whistGuidedReview(reviewed.fullHand.completedTricks, trump)?.winning).toContain("highest");
      guided.dispatch(event);
      expect(get(guided).session.session).toEqual(reviewed);
      guided.dispatch({ type: "next-trick" });
    }
    const { session: final, example } = get(guided).session;
    expect(final.fullHand.status).toBe("complete");
    expect(final.results).toEqual([]);
    const score = whistLearningScore(final.fullHand.completedTricks);
    expect(score.points).toEqual(whistSessionSettlement(final).points);
    sawGameWin ||= whistSessionSettlement(final).gameComplete;
    const recap = whistLearningRecap(final.fullHand.completedTricks, trump);
    expect(recap.length).toBeLessThanOrEqual(3);
    expect(new Set(recap.map(moment => moment.number)).size).toBe(recap.length);
    expect(recap.some(moment => moment.kind === "first-point")).toBe(true);
    expect(recap.at(-1)!.number).toBe(13);
    if (seed === 2) expect(example).toMatchObject({ trickNumber: 2, played: { id: "6H" }, alternative: { id: "QH" } });
    if (seed === 8) expect(example).toBeNull();
    guided.replay();
    expect(get(guided).session).toEqual({ session: initial, example: null });
  }
  expect(trumps.size).toBe(4);
  expect(sawGameWin).toBe(true);
});

test("Whist suggests a fresh trick only for a legal last-seat winner against an opponent", () => {
  const position: WhistLearningPosition = {
    playerHand: ["3D", "QD", "AD", "9H"].map(card), legalCardIds: ["3D", "QD", "AD"], completedTricks: [],
    currentTrick: [{ seat: "Left", card: card("7D") }, { seat: "Tutor", card: card("4D") }, { seat: "Right", card: card("JD") }],
    trump: "H"
  };
  const example = whistMissedLastSeatWin(position, "3D");
  expect(example).toMatchObject({ trickNumber: 1, played: { id: "3D" }, winner: { seat: "Right" }, alternative: { id: "QD" } });
  for (const blocked of [
    { ...position, currentTrick: position.currentTrick.slice(0, 2) },
    { ...position, legalCardIds: ["3D"] },
    { ...position, currentTrick: [position.currentTrick[0], { seat: "Tutor", card: card("KD") }, position.currentTrick[2]] },
    { ...position, currentTrick: [position.currentTrick[0], position.currentTrick[1], { seat: "Right", card: card("5H") }] }
  ] satisfies WhistLearningPosition[]) expect(whistMissedLastSeatWin(blocked, "3D")).toBeNull();
  expect(whistMissedLastSeatWin(position, "QD")).toBeNull();
  expect(whistMissedLastSeatWin(position, "9H")).toBeNull();
  expect(whistGuidedRecommendation([], "H").followUp).toBeUndefined();
  const opened: string[] = [];
  const link = guidedLessonRecommendation(whistDef.learnSteps, whistGuidedRecommendation([], "H", example), action => opened.push(action))!;
  expect(link.label).toBe("Try a fresh trick");
  expect(link.summary).toContain("Q♦ would have won this trick for your side.");
  link.onOpen();
  expect(opened).toEqual([whistGuidedFollowUpAction]);
  expect(whistDef.learnSteps.some(step => step.action === whistGuidedFollowUpAction)).toBe(false);
});

test("Whist's fresh trick is a single unhinted position graded against the actual winner and follow-suit rule", () => {
  const step = whistGuidedFollowUpStep();
  const { hand, tableBeforeChoice, tableAfterChoice, legalCardIds } = step.trick;
  expect(step.teaching).toBeUndefined();
  expect(step.followUp).toBeUndefined();
  expect(tableBeforeChoice).toHaveLength(3);
  expect(tableAfterChoice).toEqual([]);
  expect(legalCards(hand, tableBeforeChoice[0].card.suit).map(card => card.id)).toEqual(legalCardIds);
  for (const [id, outcome, winner] of [["KH", "good", "You"], ["3H", "risky", "Right"], ["9D", "illegal", "Right"]]) {
    const choice = hand.find(card => card.id === id)!;
    expect(drillDecision(step, choice).result.outcome).toBe(outcome);
    expect(trickWinner(drillTableCards(step, choice), "C")?.seat).toBe(winner);
  }
});

test("Whist coaching only sees public cards and distinguishes legality from partnership advice", () => {
  const hand = createWhistSession(8).fullHand;
  const changed = { ...hand, hands: [[], [], [], []], id: "hidden-deal-seed" };
  expect(whistLearningPosition(changed)).toEqual(whistLearningPosition(hand));
  const position = { ...whistLearningPosition(hand), playerHand: [card("2C"), card("AS")], currentTrick: [], completedTricks: [] };
  expect(whistGuidance(position).rule).toContain("dealer's last card");
  expect(whistGuidance(position).rule).toContain("including trump");
  const follow = { ...position, currentTrick: [{ seat: "Left" as const, card: card("KC") }] };
  expect(whistGuidance(follow).rule).toContain("must follow clubs");
  expect(whistGuidance({ ...follow, playerHand: [card("2D")] }).rule).toContain("do not have to play or beat one");
  const partner = { ...position, currentTrick: [{ seat: "Tutor" as const, card: card("AC") }, { seat: "Right" as const, card: card("4C") }] };
  expect(whistGuidance(partner).tip).toContain("North is currently winning");
  expect(whistGuidance({ ...partner, currentTrick: [{ seat: "Tutor", card: card("3C") }, { seat: "Right", card: card("QC") }] }).tip).toContain("One player still to act");
});

test("Whist learning points match the six-trick baseline and use trump rather than rank alone", () => {
  const tricks = (count: number): CompletedHandTrick[] => Array.from({ length: 13 }, (_, i) => ({ winner: i < count ? "You" : "Left",
    winnerIndex: i < count ? 2 : 3, cards: [], penalty: 1, outcome: "won_clean_trick" }));
  expect(whistLearningScore(tricks(6)).points).toEqual({ playerSide: 0, opponentSide: 1 });
  expect(whistLearningScore(tricks(7)).points).toEqual({ playerSide: 1, opponentSide: 0 });
  expect(whistLearningScore(tricks(13)).points).toEqual({ playerSide: 7, opponentSide: 0 });
  const trick: CompletedHandTrick = { winner: "You", winnerIndex: 2, penalty: 1, outcome: "won_clean_trick", cards: [
    { seat: "Left", card: card("AH") }, { seat: "Tutor", card: card("4H") }, { seat: "Right", card: card("KH") }, { seat: "You", card: card("2D") }
  ] };
  expect(whistLearningTrick(trick, "D")?.winner.seat).toBe("You");
  expect(whistLearningTrick(trick, "S")?.winner.seat).toBe("Left");
});
