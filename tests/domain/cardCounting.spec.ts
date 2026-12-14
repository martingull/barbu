import { expect, test } from "@playwright/test";
import { startMemoryHand, transitionMemoryHand, memoryHandQuestion, memoryCheckpointQuestion, memoryHandDefinitions } from "../../src/domain/cardCountingSession";
import { buildTrumpMemoryQuestion, buildWhistWinnerQuestion, buildDangerMemoryQuestion,
  buildWhistMemoryQuestion, buildWhistVoidApplication, memoryAnswerCorrect, type MemoryExercise } from "../../src/domain/cardCountingQuestions";
import { typescriptHandEngine } from "../../src/domain/handEngine";
import { memoryEvidence, memoryCheckReview, memoryAnswerText, memoryApplicationResult } from "../../src/features/card-counting/countingPresentation";
import type { TableCard } from "../../src/domain/types";
import { standardDeck } from "../../src/domain/deck";

test("counting questions use only played cards and preserve their existing seed choices", () => {
  const tricks: TableCard[][] = [[
    { seat: "Tutor", card: { id: "2H", rank: "2", suit: "H", label: "2H" } },
    { seat: "Right", card: { id: "KH", rank: "K", suit: "H", label: "KH" } },
    { seat: "You", card: { id: "QH", rank: "Q", suit: "H", label: "QH" } },
    { seat: "Left", card: { id: "QC", rank: "Q", suit: "C", label: "QC" } }
  ]];
  expect(buildTrumpMemoryQuestion(tricks, 2)).toMatchObject({ kind: "count", answer: 3 });
  expect(buildDangerMemoryQuestion(tricks, 2)).toMatchObject({ kind: "count", answer: 2 });
  expect(buildWhistMemoryQuestion(tricks, "H", 2)).toMatchObject({ kind: "void_spotter", answer: "Left", targetSuit: "H" });
  for (let seed = 1; seed < 32; seed++) {
    for (const question of [buildTrumpMemoryQuestion(tricks, seed),
      buildDangerMemoryQuestion(tricks, seed), buildWhistMemoryQuestion(tricks, "H", seed)]) {
      if ("options" in question) {
        expect(question.options).toHaveLength(4);
        expect(new Set(question.options).size).toBe(4);
        expect(question.options).toContain(question.answer);
      } else if ("targetCard" in question && question.kind !== "boss_card") {
        expect(question.answer).toBe(tricks.flat().some(play => play.card.id === question.targetCard.id));
      }
    }
  }
});

test("Whist winner tracking includes aces, held cards and exhausted suits without guessing other hands", () => {
  const deck = standardDeck();
  const card = (id: string) => deck.find(candidate => candidate.id === id)!;
  const history = (...ids: string[]): TableCard[][] => ids.map(id => [{ seat: "Tutor", card: card(id) }]);
  expect(buildWhistWinnerQuestion("notice", [], [card("QC")], "C", "H", 1))
    .toMatchObject({ targetCard: card("AC"), answer: false });
  expect(buildWhistWinnerQuestion("notice", history("AC"), [card("QC")], "C", "H", 1))
    .toMatchObject({ targetCard: card("AC"), answer: true });
  const played = history("AC", "KC");
  const track = buildWhistWinnerQuestion("track", played, [card("QC")], "C", "H", 1);
  expect(track).toMatchObject({ kind: "winner_track", answer: 12, highestCard: card("QC"), held: true });
  expect(memoryEvidence("high-card-memory", track, played).cards).toEqual([card("AC"), card("KC")]);
  expect(buildWhistWinnerQuestion("track", history(...deck.filter(item => item.suit === "C").map(item => item.id)), [], "C", "H", 1))
    .toMatchObject({ kind: "winner_track", answer: 0 });
  expect(buildWhistWinnerQuestion("apply", history("AC"), [card("QC")], "C", "H", 1))
    .toMatchObject({ kind: "winner_apply", answer: true, higherCard: card("KC") });
  const application = buildWhistWinnerQuestion("apply", played, [card("QC")], "C", "H", 1);
  expect(application).toMatchObject({ answer: false, trumpRisk: true });
  expect(memoryAnswerText(application)).toContain("could still trump it");
  const trumps = deck.filter(item => item.suit === "H");
  expect(buildWhistWinnerQuestion("apply", history("AC", "KC", ...trumps.slice(1).map(item => item.id)), [card("QC"), trumps[0]], "C", "H", 1))
    .toMatchObject({ answer: false, trumpRisk: false });
  expect(buildWhistWinnerQuestion("apply", played, [card("AD"), card("AH")], "C", "H", 1))
    .toMatchObject({ targetCard: card("AD"), answer: false, trumpRisk: true });
  expect(memoryApplicationResult([{ question: application, answer: true, tricks: played }])?.revisit?.action).toBe("highest-remaining");
});

test("memory questions accept every demonstrated void and reject unsupported seats", () => {
  const card = (id: string) => standardDeck().find(card => card.id === id)!;
  const tricks: TableCard[][] = [[
    { seat: "Tutor", card: card("2C") }, { seat: "Right", card: card("2D") },
    { seat: "You", card: card("3C") }, { seat: "Left", card: card("2H") }
  ]];
  const question = buildWhistMemoryQuestion(tricks, "S", 3);
  expect(question).toMatchObject({ kind: "void_spotter", targetSuit: "C", answers: ["Right", "Left"] });
  expect(memoryAnswerCorrect(question, "Right")).toBe(true);
  expect(memoryAnswerCorrect(question, "Left")).toBe(true);
  expect(memoryAnswerCorrect(question, "Tutor")).toBe(false);
  expect(memoryAnswerCorrect(question, null)).toBe(false);
});

test("applying a void distinguishes an unknown trump from public proof of safety", () => {
  const card = (id: string) => standardDeck().find(candidate => candidate.id === id)!;
  const hearts: TableCard[] = [
    { seat: "Tutor", card: card("2H") }, { seat: "Right", card: card("2C") },
    { seat: "You", card: card("4H") }, { seat: "Left", card: card("3H") }
  ];
  expect(buildWhistVoidApplication([], "C", [])).toBeNull();
  expect(buildWhistVoidApplication([hearts], "H", [])).toBeNull();
  const risky = buildWhistVoidApplication([hearts], "C", [card("KH")]);
  expect(risky?.recall.answers).toEqual(["Right"]);
  expect(risky?.question).toMatchObject({ opponent: "Right", targetSuit: "H", answer: false, clue: "unaccounted" });
  const clubs: TableCard[] = [
    { seat: "You", card: card("AC") }, { seat: "Left", card: card("3C") },
    { seat: "Tutor", card: card("4C") }, { seat: "Right", card: card("2D") }
  ];
  expect(buildWhistVoidApplication([hearts, clubs], "C", [])?.question).toMatchObject({ answer: true, clue: "void-in-trump" });
  const knownTrumps = standardDeck().filter(candidate => candidate.suit === "C" && candidate.id !== "2C");
  expect(buildWhistVoidApplication([hearts], "C", knownTrumps)?.question).toMatchObject({ answer: true, clue: "all-trumps-known" });
});

test("boss-card questions include both answers derived from visible history", () => {
  const bossAnswers = new Set<boolean>();
  const deck = standardDeck();
  const tricks: TableCard[][] = [["Tutor", "Right", "You", "Left"].map((seat, i) => ({
    seat: seat as TableCard["seat"], card: deck.find(card => card.id === ["AC", "2C", "3C", "KC"][i])!
  }))];
  for (let seed = 0; seed < 100; seed++) {
    const question = buildWhistMemoryQuestion(tricks, "H", seed);
    if (question.kind === "boss_card") {
      bossAnswers.add(question.answer);
      expect(question.answer).toBe(question.targetCard.id === "QC");
    }
  }
  expect(bossAnswers).toEqual(new Set([true, false]));
  const allClubs = deck.filter(card => card.suit === "C");
  const exhausted = allClubs.map(card => [{ seat: "Tutor" as const, card }]);
  for (let seed = 0; seed < 32; seed++) expect(buildWhistMemoryQuestion(exhausted, "H", seed).kind).not.toBe("boss_card");
});

test("actual Whist memory checkpoints award credit to every demonstrated void without double scoring", () => {
  let checkedMultiple = false;
  for (let seed = 0; seed < 64 && !checkedMultiple; seed++) {
    let session = startMemoryHand("whist-memory", seed);
    for (let trick = 0; trick < 11; trick++) {
      session = transitionMemoryHand(session, { type: "play-card", cardId: session.fullHand.legalCardIds[0] });
      if (memoryCheckpointQuestion(session)) session = transitionMemoryHand(session, { type: "next" });
      for (let question = memoryHandQuestion(session); question && !checkedMultiple; question = memoryHandQuestion(session)) {
        if (question.kind === "void_spotter" && question.answers.length > 1) {
          for (const answer of question.answers) {
            const checked = transitionMemoryHand(transitionMemoryHand(session, { type: "answer", answer }), { type: "check" });
            expect(checked.clean).toBe(session.clean + 1);
            expect(checked.attempts).toBe(session.attempts + 1);
            expect(transitionMemoryHand(checked, { type: "check" })).toBe(checked);
          }
          checkedMultiple = true;
        }
        session = transitionMemoryHand(transitionMemoryHand(transitionMemoryHand(session, { type: "answer", answer: question.answer }), { type: "check" }), { type: "next" });
      }
      session = transitionMemoryHand(session, { type: "next" });
    }
  }
  expect(checkedMultiple).toBe(true);
});

for (const exercise of Object.keys(memoryHandDefinitions) as MemoryExercise[]) {
  test(`${exercise} uses the real hand engine, gates checkpoints, settles once and replays the same deal`, () => {
    for (const seed of [1, 3, 17, 51]) {
      let session = startMemoryHand(exercise, seed);
      const initial = structuredClone(session);
      expect(session.fullHand).toEqual(typescriptHandEngine(memoryHandDefinitions[exercise].contract)!.start({ seed }));
      expect(transitionMemoryHand(session, { type: "check" })).toBe(session);
      const checkpoints: number[] = [];
      for (let trick = 1; trick <= 13; trick++) {
        const previous = structuredClone(session);
        const id = session.fullHand.legalCardIds[0];
        const expected = typescriptHandEngine(session.fullHand.contract)!.transition(session.fullHand, { type: "play-card", cardId: id });
        const next = transitionMemoryHand(session, { type: "play-card", cardId: id });
        expect(session).toEqual(previous);
        session = next;
        expect(session.fullHand).toEqual(expected);
        const checkpoint = memoryCheckpointQuestion(session);
        expect(memoryHandQuestion(session)).toBeNull();
        if (checkpoint) {
          expect(transitionMemoryHand(session, { type: "answer", answer: checkpoint.answer })).toBe(session);
          expect(session.fullHand.completedTricks.at(-1)!.cards).toHaveLength(4);
          const hidden = transitionMemoryHand(session, { type: "next" });
          expect(hidden.fullHand).toEqual(session.fullHand);
          expect(hidden.memoryHidden).toBe(true);
          session = hidden;
        }
        for (let question = memoryHandQuestion(session); question; question = memoryHandQuestion(session)) {
          if (question.kind !== "void_application") checkpoints.push(trick);
          expect(transitionMemoryHand(session, { type: "next" })).toBe(session);
          expect(transitionMemoryHand(session, { type: "answer", answer: "You" })).toBe(session);
          expect(transitionMemoryHand(session, { type: "play-card", cardId: session.fullHand.legalCardIds[0] })).toBe(session);
          const before = session;
          session = transitionMemoryHand(session, { type: "answer", answer: question.answer });
          session = transitionMemoryHand(session, { type: "check" });
          expect(transitionMemoryHand(session, { type: "check" })).toBe(session);
          expect(transitionMemoryHand(session, { type: "answer", answer: false })).toBe(session);
          if (question.kind === "void_application") {
            expect(session.attempts).toBe(before.attempts);
            expect(session.clean).toBe(before.clean);
            expect(session.fullHand).toBe(before.fullHand);
            expect(session.reviews.at(-2)?.question.kind).toBe("void_spotter");
          }
          session = transitionMemoryHand(session, { type: "next" });
        }
        session = transitionMemoryHand(session, { type: "next" });
      }
      expect(checkpoints).toEqual(memoryHandDefinitions[exercise].checkpoints);
      expect(session.fullHand.status).toBe("complete");
      expect(session.attempts).toBe(3);
      expect(session.clean).toBe(3);
      const recall = session.reviews.filter(check => check.question.kind !== "void_application");
      expect(recall.map(check => check.tricks.length)).toEqual(memoryHandDefinitions[exercise].checkpoints);
      if (exercise === "high-card-memory") expect(recall.map(check => check.question.kind)).toEqual(["winner_notice", "winner_track", "winner_apply"]);
      expect(session.reviews.length - recall.length).toBeLessThanOrEqual(exercise === "whist-memory" ? 1 : 0);
      for (const check of session.reviews) {
        expect(memoryCheckReview(exercise, check).result.clean).toBe(true);
        const evidence = memoryEvidence(exercise, check.question, check.tricks);
        expect(evidence.cards.every(card => check.tricks.flat().some(play => play.card.id === card.id))).toBe(true);
      }
      expect(transitionMemoryHand(session, { type: "next" })).toBe(session);
      expect(transitionMemoryHand(session, { type: "replay" })).toEqual(initial);
    }
  });
}
