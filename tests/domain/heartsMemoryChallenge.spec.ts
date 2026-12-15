import { expect, test } from "@playwright/test";
import { advanceHeartsMemory, answerHeartsMemory, heartsMemoryAnswer, heartsMemoryEvidence, heartsMemoryVoid, startHeartsMemory } from "../../src/domain/heartsMemoryChallenge";
import { heartsPoints, legalHeartsCards } from "../../src/domain/heartsRules";
import { heartsScoredSeatPenalties } from "../../src/domain/heartsSession";
import { trickWinner } from "../../src/domain/trickTakingRules";
import type { Seat, TableCard } from "../../src/domain/types";

const seats: Seat[] = ["You", "Left", "Tutor", "Right"];

test("Hearts memory positions use legal consecutive tricks and score the safe choice", () => {
  for (let seed = 0; seed < 36; seed++) {
    for (const round of startHeartsMemory(seed).rounds) {
      const trickCards = round.tricks.map(trick => trick.cards);
      if (round.kind === "moon") trickCards.push(round.decisionTrick);
      const allCards = [...Object.values(round.hands).flat(), ...trickCards.flat().map(play => play.card)];
      expect(allCards).toHaveLength(16);
      expect(new Set(allCards.map(card => card.id)).size).toBe(16);
      expect(round.tricks[1].cards[0].seat).toBe(round.tricks[0].winner);
      expect(round.tricks[1].winner).toBe(round.kind === "moon" ? "Left" : "You");
      if (round.kind === "moon") expect(round.decisionTrick[0].seat).toBe(round.tricks[1].winner);
      for (const trick of round.tricks) expect(trickWinner(trick.cards)?.seat).toBe(trick.winner);
      for (const [index, trick] of trickCards.entries()) {
        for (const [i, play] of trick.entries()) {
          expect(play.seat).toBe(seats[(seats.indexOf(trick[0].seat) + i) % 4]);
          const pastHand = [...round.hands[play.seat], ...trickCards.slice(index).flat()
            .filter(entry => entry.seat === play.seat).map(entry => entry.card)];
          expect(legalHeartsCards(pastHand, i === 0 ? undefined : trick[0].card.suit, false, true)).toContain(play.card);
        }
      }
      if (round.kind === "void") {
        const voidSeat = heartsMemoryEvidence(round)!.seat;
        expect(round.hands[voidSeat].some(card => card.suit === "S")).toBe(false);
        expect(round.hands[voidSeat].some(card => heartsPoints(card) === 1)).toBe(true);
        continue;
      }
      const [high, low] = round.hands.You;
      const evidence = heartsMemoryEvidence(round);
      if (round.kind === "moon") {
        const pointsBefore = { You: 0, Left: 0, Tutor: 0, Right: 24 };
        for (const trick of round.tricks) pointsBefore[trick.winner] += trick.cards.reduce((sum, play) => sum + heartsPoints(play.card), 0);
        expect(legalHeartsCards(round.hands.You, round.decisionTrick[0].card.suit, false, true)).toHaveLength(2);
        expect(trickWinner([...round.decisionTrick, { seat: "You", card: high }])?.seat).toBe("You");
        expect(trickWinner([...round.decisionTrick, { seat: "You", card: low }])?.seat).toBe("Right");
        const take = heartsScoredSeatPenalties({ ...pointsBefore, You: 1 }).You;
        const duck = heartsScoredSeatPenalties({ ...pointsBefore, Right: pointsBefore.Right + 1 }).You;
        expect(take).toBe(1);
        expect(duck).toBe(evidence?.seat === "Right" ? 26 : 0);
        expect(heartsMemoryAnswer(round)).toBe(take < duck ? high.id : low.id);
        continue;
      }
      const tryLead = (lead: typeof high) => {
        const plays: TableCard[] = [{ seat: "You", card: lead }];
        for (const seat of seats.slice(1)) {
          const choices = legalHeartsCards(round.hands[seat], lead.suit, false, true);
          plays.push({ seat, card: choices.find(card => heartsPoints(card) > 0) ?? choices[0] });
        }
        return { winner: trickWinner(plays)?.seat, points: plays.reduce((sum, play) => sum + heartsPoints(play.card), 0) };
      };
      if (round.kind === "safe-suit") {
        const riskySuit = heartsMemoryVoid(round)!.suit;
        for (const lead of round.hands.You) {
          expect(tryLead(lead)).toEqual({ winner: "You", points: lead.suit === riskySuit ? 1 : 0 });
          expect(heartsMemoryAnswer(round) === lead.id).toBe(lead.suit !== riskySuit);
        }
        continue;
      }
      expect(tryLead(low).winner).not.toBe("You");
      expect(tryLead(high)).toEqual({ winner: "You", points: evidence ? 0 : round.kind === "queen" ? 13 : 1 });
      expect(heartsMemoryAnswer(round)).toBe(evidence ? high.id : low.id);
    }
  }
});

test("Hearts memory waits for both tricks, scores each answer once and varies evidence by seed", () => {
  const runs = [12, 13, 14, 15].map(startHeartsMemory);
  expect(runs.map(run => run.rounds.slice(0, 3).map(position => Boolean(heartsMemoryEvidence(position))))).toEqual([
    [true, true, true], [false, true, true], [true, true, false], [false, true, false]
  ]);
  expect(new Set(runs.map(run => heartsMemoryAnswer(run.rounds[1]))).size).toBe(3);
  expect(runs.map(run => heartsMemoryAnswer(run.rounds[3]))).toEqual(["AD", "AC", "AD", "AC"]);
  expect(runs.map(run => heartsMemoryAnswer(run.rounds[4]))).toEqual(["AC", "AC", "2C", "2C"]);
  let run = runs[0];
  for (const [index, round] of run.rounds.entries()) {
    const correct = heartsMemoryAnswer(round);
    expect(answerHeartsMemory(run, correct)).toBe(run);
    run = advanceHeartsMemory(run);
    expect(answerHeartsMemory(run, correct)).toBe(run);
    run = advanceHeartsMemory(run);
    expect(advanceHeartsMemory(run)).toBe(run);
    expect(answerHeartsMemory(run, "invalid")).toBe(run);
    if (index !== 1) expect(answerHeartsMemory(run, round.hands.You.find(card => card.id !== correct)!.id).answers.at(-1)?.correct).toBe(false);
    run = answerHeartsMemory(run, correct);
    expect(run.answers).toHaveLength(index + 1);
    expect(run.answers.at(-1)).toEqual({ choice: correct, correct: true });
    expect(answerHeartsMemory(run, correct)).toBe(run);
    run = advanceHeartsMemory(run);
  }
  expect(run.phase).toBe("complete");
});
