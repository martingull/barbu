import { expect, test } from "@playwright/test";
import { advanceCashWinner, cashSweepGuaranteed, cashWinnerLegalCards, judgeCashWinner, playCashWinner, startCashWinner, type CashWinnerRun } from "../../src/domain/cashWinner";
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
    expect(run.positions.map(position => position.kind)).toEqual(["promote", "ruff", "sweep"]);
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
    expect(advanceCashWinner(correct).phase).toBe("complete");
  }
});
