import { expect, test } from "@playwright/test";
import { advanceMemoryChallenge, chooseMemoryAnswer, countMemoryEvidence, countMemoryReplay, memoryChallengeLength, memoryChallengeScore, memoryChallengeStars,
  memoryChallengeTricks, outstandingHigherCards, playedHigherCards, recordMemoryChallenge, startCountChallenge, startMemoryChallenge, startVoidChallenge,
  voidChoiceSeats, voidMemoryEvidence } from "../../src/domain/cardMemoryChallenge";
import { demonstratedVoids } from "../../src/domain/cardCountingQuestions";
import { opponentProfiles } from "../../src/domain/opponentProfiles";
import { cardRank, legalCards, trickWinner } from "../../src/domain/trickTakingRules";
import { normalizeMemoryChallengeRecords } from "../../src/persistence/cardMemoryChallengeSave";
import { standardDeck } from "../../src/domain/deck";

test("Count trumps generates five fresh counting positions with bounded totals and difficulty", () => {
  for (const profile of opponentProfiles) {
    const suits = new Set<string>(), totals = new Set<number>();
    const length = memoryChallengeTricks[profile];
    for (let seed = 0; seed < 32; seed++) {
      const session = startCountChallenge(seed, profile);
      expect(session.positions).toHaveLength(memoryChallengeLength);
      expect(session).toEqual(startCountChallenge(seed, profile));
      expect(session.positions).not.toEqual(startCountChallenge(seed + 1, profile).positions);
      for (const position of session.positions) {
        expect(position.groups).toHaveLength(length);
        expect(position.groups.every(group => group.length === 4)).toBe(true);
        const shown = position.groups.flat();
        const total = shown.filter(card => card.suit === position.suit).length;
        expect(new Set(shown.map(card => card.id)).size).toBe(length * 4);
        expect(countMemoryEvidence(position).reduce((sum, count) => sum + count, 0)).toBe(total);
        expect(position.options).toContain(total);
        expect(new Set(position.options).size).toBe(4);
        expect(position.options.every(option => Number.isInteger(option) && option >= 0 && option <= shown.length)).toBe(true);
        suits.add(position.suit);
        totals.add(total);
      }
    }
    expect(suits).toEqual(new Set(profile === "jack" ? ["H"] : ["C", "D", "H", "S"]));
    expect(totals.has(0)).toBe(true);
    expect(totals.size).toBeGreaterThanOrEqual(4);
  }
});

test("Count trumps replays zero-count groups and identifies a matching earlier subtotal", () => {
  const deck = standardDeck();
  const position = { kind: "count" as const, suit: "H" as const, options: [2, 3, 4, 5], groups: [
    ["2H", "3H", "2S", "2C"], ["4S", "5S", "6S", "7S"], ["4H", "5H", "6H", "8S"]
  ].map(group => group.map(id => deck.find(card => card.id === id)!)) };
  expect(countMemoryReplay(position, "2")).toEqual({ steps: [{ added: 2, total: 2 }, { added: 0, total: 2 }, { added: 3, total: 5 }],
    total: 5, matchedGroup: 2 });
  for (const choice of ["3", "5", undefined]) expect(countMemoryReplay(position, choice).matchedGroup).toBe(0);
});

test("Count trumps credits one valid total per round after all groups have been hidden", () => {
  let session = startCountChallenge(37, "barbu");
  const original = structuredClone(session);
  for (let index = 0; index < memoryChallengeLength; index++) {
    const position = session.positions[index];
    const total = position.groups.flat().filter(card => card.suit === position.suit).length;
    for (let group = 0; group < 3; group++) {
      expect(session).toMatchObject({ phase: "observe", observation: group });
      expect(chooseMemoryAnswer(session, String(total))).toBe(session);
      session = advanceMemoryChallenge(session);
    }
    expect(session.phase).toBe("choose");
    expect(advanceMemoryChallenge(session)).toBe(session);
    for (const invalid of ["", "-1", "13", `0${total}`]) expect(chooseMemoryAnswer(session, invalid)).toBe(session);
    const choice = index === 0 ? position.options.find(value => value !== total)! : total;
    session = chooseMemoryAnswer(session, String(choice));
    expect(chooseMemoryAnswer(session, String(total))).toBe(session);
    session = advanceMemoryChallenge(session);
  }
  expect(session.phase).toBe("complete");
  expect(memoryChallengeScore(session)).toBe(4);
  expect(recordMemoryChallenge({}, session)).toEqual({ barbu: { best: 4, rounds: 1, perfect: 0 } });
  expect(startCountChallenge(37, "barbu")).toEqual(original);
});

test("generated challenges have legal, connected tricks and exactly one established lead", () => {
  for (const profile of opponentProfiles) {
    const variants = new Set<string>();
    for (let seed = 1; seed <= 64; seed++) {
      const challenge = startMemoryChallenge(seed, profile);
      expect(challenge.positions).toHaveLength(memoryChallengeLength);
      for (const p of challenge.positions) {
        variants.add(JSON.stringify(p));
        expect(p.tricks).toHaveLength(memoryChallengeTricks[profile]);
        expect(p.choices).toHaveLength(2);
        const cards = [...p.choices, ...p.tricks.flat().map(play => play.card)];
        expect(new Set(cards.map(card => card.id)).size).toBe(cards.length);
        for (const [i, trick] of p.tricks.entries()) {
          expect(trick).toHaveLength(4);
          expect(new Set(trick.map(play => play.seat)).size).toBe(4);
          expect(new Set(trick.map(play => play.card.suit)).size).toBe(profile === "jack" ? 2 : 1);
          if (i > 0) expect(trick[0].seat).toBe(trickWinner(p.tricks[i - 1])?.seat);
          const south = trick.find(play => play.seat === "You")!;
          expect(legalCards([south.card, ...p.choices], trick[0].card.suit)).toContain(south.card);
        }
        expect(trickWinner(p.tricks.at(-1)!)?.seat).toBe("You");
        const candidates = p.choices.filter(card => outstandingHigherCards(p, card).length === 0);
        expect(candidates).toHaveLength(1);
        const [correct] = candidates;
        const evidence = playedHigherCards(p, correct);
        expect(evidence).toHaveLength(14 - cardRank(correct));
        expect(p.tricks.some(trick => evidence.every(card => trick.some(play => play.card.id === card.id)))).toBe(true);
      }
      expect(startMemoryChallenge(seed, profile)).toEqual(challenge);
    }
    expect(variants.size).toBeGreaterThan(100);
  }
});

test("Jack cannot be solved by matching the led suit or the first discard", () => {
  let total = 0;
  let safeSuitWasLed = 0;
  const rankCases = new Set<string>();
  const ledCounts = Array<number>(memoryChallengeLength).fill(0);
  for (let seed = 1; seed <= 100; seed++) {
    const challenge = startMemoryChallenge(seed, "jack");
    for (const [round, position] of challenge.positions.entries()) {
      const led = position.tricks[0][0].card.suit;
      const safe = position.choices.find(card => outstandingHigherCards(position, card).length === 0)!;
      if (safe.suit === led) {
        safeSuitWasLed += 1;
        ledCounts[round] += 1;
      }
      total += 1;
      rankCases.add(`${safe.rank}:${safe.suit === led ? "led" : "discarded"}`);
      for (const choice of position.choices) {
        expect(position.tricks[0].filter(play => play.card.suit === choice.suit)).toHaveLength(2);
      }
    }
  }
  expect(safeSuitWasLed / total).toBeGreaterThan(0.3);
  expect(safeSuitWasLed / total).toBeLessThan(0.7);
  for (const count of ledCounts) {
    expect(count).toBeGreaterThan(30);
    expect(count).toBeLessThan(70);
  }
  expect(rankCases).toEqual(new Set(["K:led", "K:discarded", "Q:led", "Q:discarded"]));
});

test("only committed decisions count, each session records a bounded personal best", () => {
  let session = startMemoryChallenge(27, "barbu");
  expect(chooseMemoryAnswer(session, session.positions[0].choices[0].id)).toBe(session);
  expect(recordMemoryChallenge({}, session)).toEqual({});
  for (let i = 0; i < 5; i++) {
    while (session.phase === "observe") session = advanceMemoryChallenge(session);
    const p = session.positions[i];
    expect(advanceMemoryChallenge(session)).toBe(session);
    expect(chooseMemoryAnswer(session, "not-a-card")).toBe(session);
    const selected = p.choices.find(card => (outstandingHigherCards(p, card).length === 0) === (i !== 1))!;
    session = chooseMemoryAnswer(session, selected.id);
    expect(chooseMemoryAnswer(session, selected.id)).toBe(session);
    expect(session.answers).toHaveLength(i + 1);
    session = advanceMemoryChallenge(session);
  }
  expect(session.phase).toBe("complete");
  expect(memoryChallengeScore(session)).toBe(4);
  expect(memoryChallengeStars(4)).toBe(2);
  const records = recordMemoryChallenge({ barbu: { best: 5, perfect: 1, rounds: 1 } }, session);
  expect(records.barbu).toEqual({ best: 5, perfect: 1, rounds: 2 });
  expect(normalizeMemoryChallengeRecords(records)).toEqual(records);
  expect(normalizeMemoryChallengeRecords({ jack: { best: 7, rounds: 1, perfect: 0 } })).toEqual({});
});

test("Who's Out generates legal observations with one demonstrated answer for the named suit", () => {
  for (const profile of opponentProfiles) {
    const targetIndices = new Set<number>();
    const answerSeats = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const challenge = startVoidChallenge(seed, profile);
      expect(challenge.positions).toHaveLength(memoryChallengeLength);
      for (const position of challenge.positions) {
        const played = position.tricks.flat();
        expect(position.tricks).toHaveLength(memoryChallengeTricks[profile]);
        expect(new Set(played.map(play => play.card.id)).size).toBe(played.length);
        for (const [index, trick] of position.tricks.entries()) {
          expect(trick).toHaveLength(4);
          expect(new Set(trick.map(play => play.seat)).size).toBe(4);
          if (index > 0) expect(trick[0].seat).toBe(trickWinner(position.tricks[index - 1])?.seat);
          for (const { card, seat } of trick) {
            const remaining = position.tricks.slice(index).flat().filter(play => play.seat === seat).map(play => play.card);
            expect(legalCards(remaining, trick[0].card.suit)).toContain(card);
          }
        }
        const clue = voidMemoryEvidence(position)!;
        expect(demonstratedVoids(position.tricks).filter(v => v.suit === position.suit))
          .toEqual([{ suit: position.suit, seat: clue.discard.seat }]);
        expect(voidChoiceSeats).toContain(clue.discard.seat);
        targetIndices.add(position.tricks.indexOf(clue.trick));
        answerSeats.add(clue.discard.seat);
      }
      expect(startVoidChallenge(seed, profile)).toEqual(challenge);
    }
    expect(targetIndices.size).toBe(memoryChallengeTricks[profile]);
    expect(answerSeats.size).toBe(voidChoiceSeats.length);
  }
});

test("Who's Out grades one committed seat answer and reuses five-round scoring", () => {
  let session = startVoidChallenge(37, "dame");
  expect(chooseMemoryAnswer(session, "Tutor")).toBe(session);
  for (const [index, position] of session.positions.entries()) {
    while (session.phase === "observe") session = advanceMemoryChallenge(session);
    const correct = voidMemoryEvidence(position)!.discard.seat;
    const choice = index === 0 ? voidChoiceSeats.find(seat => seat !== correct)! : correct;
    expect(chooseMemoryAnswer(session, "You")).toBe(session);
    session = chooseMemoryAnswer(session, choice);
    expect(chooseMemoryAnswer(session, correct)).toBe(session);
    expect(session.answers[index]).toEqual({ choice, correct: index !== 0 });
    session = advanceMemoryChallenge(session);
  }
  expect(session.phase).toBe("complete");
  expect(recordMemoryChallenge({}, session)).toEqual({ dame: { best: 4, rounds: 1, perfect: 0 } });
});
