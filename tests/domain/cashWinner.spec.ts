import { expect, test } from "@playwright/test";
import { advanceCashWinner, answerCashRecall, cashRecallThreat, cashSweepGuaranteed, cashWinnerLegalCards, judgeCashWinner, playCashWinner, startCashWinner, type CashWinnerRun } from "../../src/domain/cashWinner";
import { cardRank, legalCards, trickWinner } from "../../src/domain/trickTakingRules";

function finishEnding(run: CashWinnerRun, playerCards: readonly string[]) {
  for (const [index, id] of playerCards.entries()) {
    const played = playCashWinner(run, id);
    expect(played).not.toBe(run);
    expect(playCashWinner(played, id)).toBe(played);
    expect(new Set(played.trick.map(play => play.seat)).size).toBe(4);
    expect(trickWinner(played.trick, played.positions[played.index].trump)?.seat).toBe(played.history.at(-1)?.winner);
    run = index === playerCards.length - 1 ? played : advanceCashWinner(played);
  }
  return run;
}

test("Cash your winner promotes the lower card only by forcing out the blocker first", () => {
  for (let seed = 0; seed < 32; seed++) {
    const run = startCashWinner(seed);
    const position = run.positions[0];
    if (position.kind !== "promote") throw Error("Expected a promotion ending");
    expect(startCashWinner(seed)).toEqual(run);
    expect(startCashWinner(seed + 1).positions).not.toEqual(run.positions);
    expect(run.positions.map(position => position.kind)).toEqual(["promote", "ruff", "sweep", "recall", "entry"]);
    const outside = [position.hands.Left, position.hands.Tutor, position.hands.Right].flat();
    expect(outside.filter(card => card.suit === position.high.suit)).toEqual([position.blocked]);
    expect(outside.some(card => card.suit === position.trump)).toBe(false);
    expect(cardRank(position.high)).toBeGreaterThan(cardRank(position.blocked));
    expect(cardRank(position.blocked)).toBeGreaterThan(cardRank(position.low));
    expect(playCashWinner(run, "bad")).toBe(run);
    expect(finishEnding(run, [position.high.id, position.low.id]).results).toEqual([true]);
    expect(finishEnding(run, [position.low.id, position.high.id]).results).toEqual([false]);
  }
});

test("Ruffing low wins all three tricks; either continuation after spending the ace fails", () => {
  const run = startCashWinner(37);
  const [promote, ruff] = run.positions;
  if (promote.kind !== "promote" || ruff.kind !== "ruff") throw Error("Unexpected ending order");
  const round = advanceCashWinner(finishEnding(run, [promote.high.id, promote.low.id]));
  const immutable = structuredClone(round);
  expect(round.trick.map(play => play.seat)).toEqual(["Left", "Tutor", "Right"]);
  expect(cashWinnerLegalCards(round)).toHaveLength(3);
  expect(ruff.hands.Left.some(card => card.suit === ruff.sideWinner.suit)).toBe(false);
  for (const play of round.trick) {
    expect(legalCards([...ruff.hands[play.seat], play.card], round.trick[0].card.suit)).toContain(play.card);
  }
  expect(finishEnding(round, [ruff.lowTrump.id, ruff.topTrump.id, ruff.sideWinner.id]).results).toEqual([true, true]);
  expect(finishEnding(round, [ruff.topTrump.id, ruff.lowTrump.id, ruff.sideWinner.id]).results).toEqual([true, false]);
  expect(finishEnding(round, [ruff.topTrump.id, ruff.sideWinner.id, ruff.lowTrump.id]).results).toEqual([true, false]);
  expect(round).toEqual(immutable);
});

test("Sweep judgment uses public clues and reveals a legal example for both answers", () => {
  for (const seed of [37, 38]) {
    let run = startCashWinner(seed);
    const [promote, ruff, sweep] = run.positions;
    if (promote.kind !== "promote" || ruff.kind !== "ruff" || sweep.kind !== "sweep") throw Error("Unexpected ending order");
    run = advanceCashWinner(finishEnding(run, [promote.high.id, promote.low.id]));
    run = advanceCashWinner(finishEnding(run, [ruff.lowTrump.id, ruff.topTrump.id, ruff.sideWinner.id]));
    const guaranteed = seed === 38;
    expect(cashSweepGuaranteed(sweep)).toBe(guaranteed);
    expect(playCashWinner(run, sweep.topTrump.id)).toBe(run);
    expect(advanceCashWinner(run)).toBe(run);
    const correct = judgeCashWinner(run, guaranteed);
    expect(correct.history.map(trick => trick.winner)).toEqual(["You", guaranteed ? "You" : "Left"]);
    expect(correct.results).toEqual([true, true, true]);
    expect(judgeCashWinner(correct, !guaranteed)).toBe(correct);
    expect(judgeCashWinner(run, !guaranteed).results).toEqual([true, true, false]);
    expect(advanceCashWinner(correct).phase).toBe("observe");
  }
});

test("Recall watches two legal tricks before grading a threat from the public cards", () => {
  for (const [seed, threat] of [[36, "safe"], [37, "trump"], [38, "higher"]] as const) {
    let run = startCashWinner(seed);
    const [promote, ruff, sweep, recall] = run.positions;
    if (promote.kind !== "promote" || ruff.kind !== "ruff" || sweep.kind !== "sweep" || recall.kind !== "recall") throw Error("Unexpected ending order");
    const observed = recall.observations.flatMap(trick => trick.cards);
    expect(new Set([...observed.map(play => play.card), ...Object.values(recall.hands).flat()].map(card => card.id)).size).toBe(16);
    expect(recall.observations[1].cards[0].seat).toBe(recall.observations[0].winner);
    expect(recall.observations[1].winner).toBe("You");
    for (const [index, trick] of recall.observations.entries()) {
      expect(new Set(trick.cards.map(play => play.seat)).size).toBe(4);
      expect(trickWinner(trick.cards, recall.trump)?.seat).toBe(trick.winner);
      for (const play of trick.cards) {
        const pastHand = [...recall.hands[play.seat], ...recall.observations.slice(index).flatMap(t => t.cards)
          .filter(card => card.seat === play.seat).map(card => card.card)];
        expect(legalCards(pastHand, trick.cards[0].card.suit)).toContain(play.card);
      }
    }
    expect(cashRecallThreat(recall)).toBe(threat);
    run = advanceCashWinner(finishEnding(run, [promote.high.id, promote.low.id]));
    run = advanceCashWinner(finishEnding(run, [ruff.lowTrump.id, ruff.topTrump.id, ruff.sideWinner.id]));
    run = advanceCashWinner(judgeCashWinner(run, cashSweepGuaranteed(sweep)));
    expect(run).toMatchObject({ phase: "observe", observation: 0 });
    expect(answerCashRecall(run, threat)).toBe(run);
    run = advanceCashWinner(run);
    expect(run).toMatchObject({ phase: "observe", observation: 1 });
    run = advanceCashWinner(run);
    expect(run.phase).toBe("recall");
    expect(advanceCashWinner(run)).toBe(run);
    expect(answerCashRecall(run, threat === "safe" ? "higher" : "safe").results).toEqual([true, true, true, false]);
    const answered = answerCashRecall(run, threat);
    expect(answered.results).toEqual([true, true, true, true]);
    expect(answerCashRecall(answered, threat)).toBe(answered);
    expect(advanceCashWinner(answered)).toMatchObject({ index: 4, phase: "play" });
  }
});

test("Partner's winner has one team sweep; cashing or ruffing too soon costs a trick", () => {
  for (const seed of [36, 37, 38, 39]) {
    let run = startCashWinner(seed);
    const [promote, ruff, sweep, recall, entry] = run.positions;
    if (promote.kind !== "promote" || ruff.kind !== "ruff" || sweep.kind !== "sweep"
      || recall.kind !== "recall" || entry.kind !== "entry") throw Error("Unexpected ending order");
    run = advanceCashWinner(finishEnding(run, [promote.high.id, promote.low.id]));
    run = advanceCashWinner(finishEnding(run, [ruff.lowTrump.id, ruff.topTrump.id, ruff.sideWinner.id]));
    run = advanceCashWinner(judgeCashWinner(run, cashSweepGuaranteed(sweep)));
    run = advanceCashWinner(advanceCashWinner(run));
    run = advanceCashWinner(answerCashRecall(run, cashRecallThreat(recall)));
    const discard = entry.hands.You.find(card => card.suit !== entry.trump)!;
    const correct = finishEnding(run, [entry.lowTrump.id, discard.id, entry.topTrump.id]);
    expect(correct.results).toEqual([true, true, true, true, true]);
    expect(correct.history.map(trick => trick.winner)).toEqual(["Tutor", "Tutor", "You"]);
    expect(correct.history[1].cards[0].card).toEqual(entry.sideWinner);
    expect(advanceCashWinner(correct).phase).toBe("complete");

    const winningLines: string[][] = [];
    function checkLines(state: CashWinnerRun, line: string[]) {
      for (const card of cashWinnerLegalCards(state)) {
        const next = playCashWinner(state, card.id);
        const path = [...line, card.id];
        if (next.hands.You.length) checkLines(advanceCashWinner(next), path);
        else if (next.results.at(-1)) winningLines.push(path);
      }
    }
    checkLines(run, []);
    expect(winningLines).toEqual([[entry.lowTrump.id, discard.id, entry.topTrump.id]]);
  }
});
