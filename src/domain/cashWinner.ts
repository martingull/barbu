import { shuffledCards, standardDeck } from "./deck";
import { cardRank, legalCards, trickWinner } from "./trickTakingRules";
import type { Card, Seat, Suit, TableCard } from "./types";

export const cashWinnerAction = "cash-your-winner";
const endingKinds = ["promote", "ruff", "sweep", "recall", "entry"] as const;
export const cashWinnerLength = endingKinds.length;
const seats: Seat[] = ["You", "Left", "Tutor", "Right"];
const suits: Suit[] = ["C", "D", "H", "S"];

type EndingHands = Record<Seat, Card[]>;
type Ending = { trump: Suit; hands: EndingHands; opening: TableCard[] };
export type CashWinnerPosition = Ending & (
  | { kind: "promote"; high: Card; blocked: Card; low: Card }
  | { kind: "ruff"; topTrump: Card; lowTrump: Card; outsideTrump: Card; sideWinner: Card; higherSide: Card }
  | { kind: "sweep"; topTrump: Card; sideWinner: Card; outside: [Card, Card]; knownPlain: Partial<Record<"Left" | "Right", Card>> }
  | { kind: "recall"; sideWinner: Card; higherSide: Card; outsideTrump: Card; observations: [EndingTrick, EndingTrick] }
  | { kind: "entry"; topTrump: Card; lowTrump: Card; partnerEntry: Card; sideWinner: Card }
);
type SweepPosition = Extract<CashWinnerPosition, { kind: "sweep" }>;
type RecallPosition = Extract<CashWinnerPosition, { kind: "recall" }>;
export type CashRecallAnswer = "safe" | "higher" | "trump";
type EndingTrick = { cards: TableCard[]; winner: Seat };
export type CashWinnerRun = {
  positions: CashWinnerPosition[]; index: number; phase: "observe" | "recall" | "judge" | "play" | "review" | "complete";
  observation: number; hands: EndingHands; trick: TableCard[]; history: EndingTrick[]; results: boolean[];
};

function buildEnding(seed: number, kind: CashWinnerPosition["kind"], runSeed: number): CashWinnerPosition {
  const [trump, side, other, filler] = shuffledCards(suits, seed);
  const deck = standardDeck();
  const card = (rank: string, suit: Suit) => deck.find(card => card.rank === rank && card.suit === suit)!;
  if (kind === "promote") {
    const [high, blocked, low] = shuffledCards([["K", "Q", "J"], ["Q", "J", "10"], ["J", "10", "9"]], seed ^ 0x3e5ad61b)[0]
      .map(rank => card(rank, side));
    return { kind, trump, high, blocked, low, opening: [], hands: {
      You: [high, low], Left: [blocked, card("9", filler)], Tutor: [card("8", other), card("J", filler)],
      Right: [card("5", other), card("7", filler)]
    } };
  }
  const topTrump = card("A", trump), sideWinner = card("K", side);
  if (kind === "entry") {
    const lowTrump = card("2", trump), partnerEntry = card("K", trump), sideWinner = card("Q", side);
    return { kind, trump, topTrump, lowTrump, partnerEntry, sideWinner, opening: [], hands: {
      You: [topTrump, lowTrump, card("3", filler)], Left: [card("4", trump), card("7", other), card("A", filler)],
      Tutor: [partnerEntry, sideWinner, card("K", filler)], Right: [card("5", trump), card("6", side), card("4", filler)]
    } };
  }
  if (kind === "recall") {
    const higherSide = card("A", side), outsideTrump = card("3", trump);
    const higherRemains = runSeed % 3 === 2, trumpRemains = runSeed % 3 === 1;
    // North wins the first trick. South ruffs North's next lead, so South
    // can lead the side card next. Either threat can survive, or neither can.
    const observations: [EndingTrick, EndingTrick] = [{ winner: "Tutor", cards: [
      { seat: "You", card: card("7", other) }, { seat: "Left", card: higherRemains ? card("6", side) : higherSide },
      { seat: "Tutor", card: card("A", other) }, { seat: "Right", card: card("5", other) }
    ] }, { winner: "You", cards: [
      { seat: "Tutor", card: card("2", filler) }, { seat: "Right", card: trumpRemains ? card("4", filler) : outsideTrump },
      { seat: "You", card: card("Q", trump) }, { seat: "Left", card: card("5", filler) }
    ] }];
    return { kind, trump, sideWinner, higherSide, outsideTrump, observations, opening: [], hands: {
      You: [topTrump, sideWinner], Left: [higherRemains ? higherSide : card("9", side), card("8", filler)],
      Tutor: [card("10", side), card("J", other)], Right: [trumpRemains ? outsideTrump : card("7", side), card("9", other)]
    } };
  }
  if (kind === "ruff") {
    const lowTrump = card(shuffledCards(["2", "3", "4", "5"], seed ^ 0x24d77e1d)[0], trump);
    const outsideTrump = card("K", trump), higherSide = card("A", side);
    return { kind, trump, topTrump, lowTrump, outsideTrump, sideWinner, higherSide,
      opening: [{ seat: "Left", card: card("2", other) }, { seat: "Tutor", card: card("4", other) }, { seat: "Right", card: card("6", other) }], hands: {
        You: [topTrump, lowTrump, sideWinner], Left: [outsideTrump, card("8", filler)],
        Tutor: [card("9", side), card("J", filler)], Right: [card("3", side), card("5", filler)]
      } };
  }
  const outside: [Card, Card] = [card("Q", trump), card("J", trump)];
  const westPlain = card("9", other), eastPlain = card("7", other);
  const split = runSeed % 2 === 0;
  return { kind, trump, topTrump, sideWinner, outside, opening: [],
    knownPlain: split ? { Left: westPlain, Right: eastPlain } : {}, hands: {
      You: [topTrump, sideWinner], Tutor: [card("8", side), card("J", filler)],
      Left: split ? [outside[0], westPlain] : outside, Right: split ? [outside[1], eastPlain] : [westPlain, eastPlain]
    } };
}

export function cashSweepGuaranteed({ knownPlain }: Pick<SweepPosition, "knownPlain">): boolean {
  // North is void. With two cards per seat, two outside trumps are forced to
  // split only if a known non-trump occupies a slot in both other hands.
  return Boolean(knownPlain.Left && knownPlain.Right);
}

export function cashRecallThreat({ observations, higherSide, outsideTrump }: RecallPosition): CashRecallAnswer {
  const seen = observations.flatMap(trick => trick.cards.map(play => play.card.id));
  if (!seen.includes(higherSide.id)) return "higher";
  return seen.includes(outsideTrump.id) ? "safe" : "trump";
}

function openEnding(positions: CashWinnerPosition[], index: number, results: boolean[]): CashWinnerRun {
  const position = positions[index];
  return { positions, index, phase: position.kind === "recall" ? "observe" : position.kind === "sweep" ? "judge" : "play",
    observation: 0, hands: position.hands,
    trick: position.opening, history: [], results };
}

export function startCashWinner(seed: number): CashWinnerRun {
  return openEnding(endingKinds.map((kind, i) => buildEnding((seed + Math.imul(i + 1, 0x9e3779b9)) >>> 0, kind, seed)), 0, []);
}

export function cashWinnerLegalCards(run: CashWinnerRun): Card[] {
  return run.phase === "play" ? legalCards(run.hands.You, run.trick[0]?.card.suit) : [];
}

function play(run: CashWinnerRun, seat: Seat, card: Card): CashWinnerRun {
  return { ...run, hands: { ...run.hands, [seat]: run.hands[seat].filter(held => held.id !== card.id) },
    trick: [...run.trick, { seat, card }] };
}

function playOthers(run: CashWinnerRun, leader: Seat): CashWinnerRun {
  const trump = run.positions[run.index].trump;
  while (run.trick.length < seats.length) {
    const seat = seats[(seats.indexOf(leader) + run.trick.length) % seats.length];
    if (seat === "You") break;
    const choices = [...legalCards(run.hands[seat], run.trick[0]?.card.suit)].sort((a, b) => cardRank(a) - cardRank(b));
    const card = choices.find(card => trickWinner([...run.trick, { seat, card }], trump)?.seat === seat) ?? choices[0];
    run = play(run, seat, card);
  }
  return run;
}

function finishTrick(run: CashWinnerRun, card: Card): CashWinnerRun {
  const next = playOthers(play(run, "You", card), run.trick[0]?.seat ?? "You");
  const winner = trickWinner(next.trick, run.positions[run.index].trump)!.seat;
  const history = [...run.history, { cards: next.trick, winner }];
  return { ...next, history, phase: "review" };
}

function startNextTrick(run: CashWinnerRun): CashWinnerRun {
  return playOthers({ ...run, phase: "play", trick: [] }, run.history.at(-1)!.winner);
}

export function playCashWinner(run: CashWinnerRun, cardId: string): CashWinnerRun {
  const card = cashWinnerLegalCards(run).find(card => card.id === cardId);
  if (!card) return run;
  const next = finishTrick(run, card);
  const partnership = run.positions[run.index].kind === "entry";
  return next.hands.You.length ? next : { ...next, results: [...run.results,
    next.history.every(trick => trick.winner === "You" || (partnership && trick.winner === "Tutor"))] };
}

export function judgeCashWinner(run: CashWinnerRun, guaranteed: boolean): CashWinnerRun {
  const position = run.positions[run.index];
  if (run.phase !== "judge" || position.kind !== "sweep") return run;
  // Show a legal line when the split is forced, or a legal counterexample
  // when the clues allow both trumps to be in one hand.
  const lead = finishTrick(run, position.topTrump);
  const next = finishTrick(startNextTrick(lead), position.sideWinner);
  return { ...next, results: [...run.results, guaranteed === cashSweepGuaranteed(position)] };
}

export function answerCashRecall(run: CashWinnerRun, answer: CashRecallAnswer): CashWinnerRun {
  const position = run.positions[run.index];
  if (run.phase !== "recall" || position.kind !== "recall") return run;
  return { ...run, phase: "review", results: [...run.results, answer === cashRecallThreat(position)] };
}

export function advanceCashWinner(run: CashWinnerRun): CashWinnerRun {
  const position = run.positions[run.index];
  if (run.phase === "observe" && position.kind === "recall") return run.observation + 1 < position.observations.length
    ? { ...run, observation: run.observation + 1 } : { ...run, phase: "recall" };
  if (run.phase !== "review") return run;
  if (position.kind !== "recall" && run.hands.You.length) return startNextTrick(run);
  return run.index + 1 === run.positions.length ? { ...run, phase: "complete" }
    : openEnding(run.positions, run.index + 1, run.results);
}
