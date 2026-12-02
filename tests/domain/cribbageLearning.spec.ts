import { expect, test } from "@playwright/test";
import { advanceCribbageOpponent, createCribbageSession, transitionCribbageSession, cribbageSuggestion, countCribbageHand, countCribbagePeg, cribbageValue } from "../../src/domain/cribbage";
import { cribbageDiscardLearning, cribbageLearningPosition, cribbagePegLearning, createCribbageGuidedSession,
  transitionCribbageGuidedSession, replayCribbageGuidedSession, cribbageGuidedComplete, type CribbageLearningPosition } from "../../src/domain/cribbageLearning";
import { cribbageGuidance, cribbageGuidedRecap, cribbageGuidedRecommendation } from "../../src/features/cribbage/cribbageGuidance";
import { guidedLessonRecommendation } from "../../src/features/guidedHandFeature";
import { cribbageDef, cribbageTopics } from "../../src/games/cribbage";
import { cribbageCourses } from "../../src/lessons/cribbage/courses";

const position = (hand: string[], run: string[] = []): CribbageLearningPosition => ({
  phase: "pegging", hand, run, count: run.reduce((sum, id) => sum + cribbageValue(id), 0), ownCrib: false, playerTurn: true
});

test("proposed pegging cards separate addition, combinations and uncertain go points", () => {
  expect(cribbagePegLearning(position(["5H"], ["10C"]), "5H")).toMatchObject({ before: 10, value: 5, after: 15, points: 2, reasons: ["fifteen"] });
  expect(cribbagePegLearning(position(["7H"], ["7D"]), "7H")).toMatchObject({ after: 14, points: 2 });
  expect(cribbagePegLearning(position(["3S"], ["4D", "2H"]), "3S")).toMatchObject({ after: 9, points: 3 });
  expect(cribbagePegLearning(position(["AS"], ["KC", "QD", "10H"]), "AS")).toMatchObject({ after: 31, points: 2 });
  expect(cribbagePegLearning(position(["2S"], ["KC", "QD", "10H"]), "2S")).toBeNull();
  expect(cribbagePegLearning(position(["5H"], ["AC"]), "5H")).toMatchObject({ points: 0, reasons: [] });
  expect(cribbagePegLearning(position(["5H"]), "7S")).toBeNull();
  expect(cribbagePegLearning({ ...position(["5H"]), playerTurn: false }, "5H")).toBeNull();
});

test("discard coaching uses six known cards, not the concealed starter, crib or opponent hand", () => {
  const session = advanceCribbageOpponent(createCribbageSession(42));
  const own = cribbageLearningPosition(session), selected = own.hand.slice(0, 2);
  const hidden = structuredClone(session);
  hidden.game.cut = "JS";
  hidden.game.seed = 999;
  hidden.game.crib = ["AH", "2H"];
  hidden.game.hands[1 - session.player] = ["3H", "4H", "5H", "6H", "7H", "8H"];
  expect(cribbageLearningPosition(hidden)).toEqual(own);
  expect(cribbageGuidance(hidden, "", selected)).toEqual(cribbageGuidance(session, "", selected));
  expect(own).not.toHaveProperty("seed");
  expect(own).not.toHaveProperty("starter");
  const choice = cribbageDiscardLearning(own, selected)!;
  expect(choice.kept).toEqual(own.hand.slice(2));
  expect(choice.discarded).toEqual(selected);
  expect(choice.minimum).toBeLessThanOrEqual(choice.maximum);
  for (const starter of ["AS", "9C", "KH"].filter(id => !own.hand.includes(id))) {
    expect(countCribbageHand(choice.kept, starter).total).toBeGreaterThanOrEqual(choice.minimum);
    expect(countCribbageHand(choice.kept, starter).total).toBeLessThanOrEqual(choice.maximum);
  }
  expect(cribbageDiscardLearning(own, [selected[0]])).toBeNull();
  expect(cribbageDiscardLearning(own, [selected[0], selected[0]])).toBeNull();
  expect(cribbageDiscardLearning(own, ["invalid", selected[0]])).toBeNull();
  expect(cribbageGuidance(session, "", selected).explanation).toContain("not a prediction");
});

test("guided deals pause on actual moves, count once, recommend a registered lesson and replay the same deal", () => {
  let endings = 0;
  for (let seed = 0; seed < 12; seed++) {
    let state = createCribbageGuidedSession(seed);
    const initial = structuredClone(state);
    const counts: string[] = [];
    for (let turn = 0; !cribbageGuidedComplete(state); turn++) {
      expect(turn).toBeLessThan(25);
      const before = structuredClone(state);
      if (state.review) {
        expect(() => transitionCribbageGuidedSession(state, { type: "play", card: "AC" })).toThrow("Read the move review");
        state = transitionCribbageGuidedSession(state, { type: "continue" });
        expect(state.session).toEqual(advanceCribbageOpponent(before.session));
      } else if (state.session.review) {
        counts.push(state.session.review.rows[state.session.review.index].label);
        state = transitionCribbageGuidedSession(state, { type: "continue" });
        expect(state.session).toEqual(state.finished ? before.session : advanceCribbageOpponent(transitionCribbageSession(before.session, { type: "continue" })));
      } else {
        const cards = cribbageSuggestion(state.session);
        const action = state.session.game.phase === "crib" ? { type: "discard" as const, cards: [cards[0], cards[1]] as [string, string] }
          : { type: "play" as const, card: cards[0] };
        const played = transitionCribbageSession(state.session, action);
        state = transitionCribbageGuidedSession(state, action);
        expect(state.session).toEqual(state.review ? played : advanceCribbageOpponent(played));
        const moment = state.moments.at(-1)!;
        if (moment.kind === "peg") {
          const actual = countCribbagePeg(before.session.game.run.map(play => play.card), action.type === "play" ? action.card : "AC");
          expect(moment.choice.points).toBe(actual.points);
          expect(moment.choice.after).toBe(actual.total);
          expect(moment.earned - moment.choice.points).toBeGreaterThanOrEqual(0);
          expect(moment.earned - moment.choice.points).toBeLessThanOrEqual(1);
          if (played.review) { expect(moment.earned).toBe(actual.points + (actual.total === 31 ? 0 : 1)); endings++; }
        }
      }
      expect(before.moments.length).toBeLessThanOrEqual(state.moments.length);
    }
    expect(state.session.review!.index).toBe(2);
    expect(counts).toEqual(["Non-dealer hand", "Dealer hand", "Dealer crib"]);
    expect(state.moments.filter(moment => moment.kind === "discard")).toHaveLength(1);
    expect(state.moments.filter(moment => moment.kind === "peg")).toHaveLength(4);
    const recap = cribbageGuidedRecap(state);
    expect(recap).toHaveLength(2);
    expect(recap[0].cards).toHaveLength(4);
    expect(recap[1].result).toContain("You earned");
    const suggestion = cribbageGuidedRecommendation(state);
    let opened = "";
    guidedLessonRecommendation(cribbageDef.learnSteps, suggestion, action => { opened = action; })!.onOpen();
    expect(cribbageTopics.some(topic => topic.action === opened)).toBe(true);
    expect(() => transitionCribbageGuidedSession(state, { type: "continue" })).toThrow("complete");
    expect(replayCribbageGuidedSession(state)).toEqual(initial);
    expect(initial.moments).toEqual([]);
  }
  expect(endings).toBeGreaterThan(0);
});

test("actual go adds one, not the hand-count score or an assumed point before play", () => {
  let state = createCribbageGuidedSession(0);
  state = { ...state, session: { ...state.session, game: { ...state.session.game, phase: "pegging", toPlay: 0, count: 26,
    hands: [["2H", "2D"], ["8S", "KS"]], run: [{ seat: 1, card: "KC" }, { seat: 0, card: "8C" }, { seat: 1, card: "8D" }] } } };
  expect(cribbagePegLearning(cribbageLearningPosition(state.session), "2H")!.points).toBe(0);
  state = transitionCribbageGuidedSession(state, { type: "play", card: "2H" });
  state = transitionCribbageGuidedSession(state, { type: "continue" });
  expect(cribbagePegLearning(cribbageLearningPosition(state.session), "2D")!.points).toBe(2);
  state = transitionCribbageGuidedSession(state, { type: "play", card: "2D" });
  expect(state.review).toMatchObject({ kind: "peg", earned: 3, reasons: ["a pair", "go"] });
  expect(cribbageGuidance(state.session, "", [], state.review).explanation).toContain("adds one");
});

test("a last-card point that reaches 121 is not relabelled go or followed by a hand count", () => {
  let state = createCribbageGuidedSession(0);
  state = { ...state, session: { ...state.session, game: { ...state.session.game, phase: "pegging", toPlay: 0,
    scores: [120, 0], count: 9, hands: [["5H"], []], run: [{ seat: 1, card: "9D" }],
    pegged: ["KC", "8C", "8D", "2C", "3H", "4C", "9D"].map((card, index) => ({ seat: index % 2, card })) } } };
  state = transitionCribbageGuidedSession(state, { type: "play", card: "5H" });
  expect(state.finished).toBe(true);
  expect(state.session.game.scores[0]).toBe(121);
  expect(state.session.review).toBeNull();
  expect(state.moments.at(-1)).toMatchObject({ kind: "peg", earned: 1, reasons: ["last card"] });
  expect(() => transitionCribbageGuidedSession(state, { type: "continue" })).toThrow("complete");
});

test("the six stable progress keys now start with a self-contained deal explanation", () => {
  expect(cribbageDef.learnSteps[0]).toMatchObject({ id: "cribbage-values", decisionFirst: false });
  expect(cribbageTopics.map(topic => topic.id)).toEqual(["cribbage-values", "cribbage-discard", "cribbage-pegging", "cribbage-go", "cribbage-hand", "cribbage-crib", "cribbage-keep-choice", "cribbage-peg-choice"]);
  expect(cribbageCourses[0].concept.body).toContain("52-card");
  expect(cribbageCourses[0].concept.body).toContain("no partnerships or trumps");
  expect(cribbageCourses[0].concept.points.map(point => point.text).join(" ")).toContain("Non-dealer plays first");
});
