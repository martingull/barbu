import { heartsAvoidanceExample, heartsLearningSelection, type HeartsLearningPosition } from "./heartsLearning";
import { heartsHaveBeenBroken, heartsPoints, legalHeartsCards } from "./heartsRules";
import { cardRank } from "./trickTakingRules";
import { addSeatPenalties, seatPenaltiesForTricks, type SeatScores } from "./trickTakingScore";
import type { Card, Seat, TableCard } from "./types";
import { heartsMatchTarget, heartsScoredSeatPenalties, type HeartsSession } from "./heartsSession";

type Choice = NonNullable<ReturnType<typeof heartsLearningSelection>>;
export type HeartsDecisionMoment = {
  number: number; kind: "avoid" | "queen" | "discard" | "moon" | "exit" | "match-pressure";
  played: Card; actual: Choice; alternative: Choice; cards: TableCard[];
  moonThreat?: Seat;
  matchComparison?: { actual: SeatScores; alternative: SeatScores };
};

// Compare a settled trick only. An early-seat choice does not determine the
// winner and an intact moon changes the value of otherwise unwanted points.
export function heartsDecisionMoment(position: HeartsLearningPosition, selectedId: string, scores?: SeatScores): HeartsDecisionMoment | undefined {
  if (position.currentTrick.length !== 3 || position.currentTrick.some(play => play.seat === "You")) return;
  const actual = heartsLearningSelection(position, selectedId);
  if (!actual) return;
  const choices = position.playerHand.filter(card => card.id !== selectedId && position.legalCardIds.includes(card.id))
    .map(card => heartsLearningSelection(position, card.id)!)
    .sort((a, b) => cardRank(a.card) - cardRank(b.card) || a.card.id.localeCompare(b.card.id));
  if (!choices.length) return;
  const base = { number: position.trickNumber, played: actual.card, actual,
    cards: [...position.currentTrick, { seat: "You" as const, card: actual.card }] };
  if (scores) {
    const prior = seatPenaltiesForTricks(position.completedTricks);
    const settle = (choice: Choice) => {
      const raw = { ...prior, [choice.winner.seat]: prior[choice.winner.seat] + choice.points };
      if (Object.values(raw).reduce((sum, value) => sum + value, 0) !== 26) return;
      return addSeatPenalties(scores, heartsScoredSeatPenalties(raw));
    };
    const actualTotals = settle(actual);
    if (actualTotals) {
      const result = (totals: SeatScores) => Math.max(...Object.values(totals)) < heartsMatchTarget ? "continues"
        : totals.You === Math.min(...Object.values(totals)) ? "lowest" : "not lowest";
      for (const alternative of choices) {
        const totals = settle(alternative);
        if (totals && result(totals) !== result(actualTotals)) return { ...base, kind: "match-pressure", alternative,
          matchComparison: { actual: actualTotals, alternative: totals } };
      }
    }
  }
  const scorers = new Set(position.completedTricks.filter(trick => trick.penalty > 0).map(trick => trick.winner));
  const threat = scorers.size === 1 ? [...scorers][0] : undefined;
  if (threat && threat !== "Unknown" && threat !== "You") {
    const stops = (choice: Choice) => choice.points > 0 && choice.winner.seat !== threat;
    const alternative = choices.find(choice => stops(choice) !== stops(actual)
      && (choice.points > 0 && choice.winner.seat === threat || actual.points > 0 && actual.winner.seat === threat));
    if (alternative) return { ...base, kind: "moon", alternative, moonThreat: threat };
  }
  if (scorers.size < 2) return;
  const example = heartsAvoidanceExample({ ...position, playerHand: [...position.playerHand].sort((a, b) => cardRank(a) - cardRank(b) || a.id.localeCompare(b.id)) }, selectedId);
  if (example) return { ...base, kind: example.action, alternative: heartsLearningSelection(position, example.alternative.id)! };
  if (actual.winner.seat !== "You") {
    const penalty = choices.find(choice => choice.winner.seat === "You" && choice.points > 0);
    if (penalty) return { ...base, kind: penalty.card.id === "QS" || position.currentTrick.some(play => play.card.id === "QS") ? "queen" : "avoid", alternative: penalty };
    if (!actual.followedSuit) {
      const discard = choices.filter(choice => choice.winner.seat === actual.winner.seat && !choice.followedSuit)
        .sort((a, b) => heartsPoints(b.card) - heartsPoints(a.card) || cardRank(b.card) - cardRank(a.card) || a.card.id.localeCompare(b.card.id))
        .find(choice => heartsPoints(choice.card) !== heartsPoints(actual.card));
      if (discard) return { ...base, kind: "discard", alternative: discard };
    }
  }
  // A point-free win is not an error. The comparison only describes who
  // would lead next, without predicting a future penalty.
  if (actual.points === 0) {
    const exit = choices.find(choice => choice.points === 0 && (choice.winner.seat === "You") !== (actual.winner.seat === "You"));
    if (exit) return { ...base, kind: "exit", alternative: exit };
  }
}

export function heartsCompletedDecisions(session: HeartsSession): HeartsDecisionMoment[] {
  const hand = session.fullHand, tricks = hand.completedTricks;
  if (session.phase !== "playing" || hand.status !== "complete" || tricks.length !== 13 || tricks.some(trick => trick.cards.length !== 4)
    || new Set(tricks.flatMap(trick => trick.cards.map(play => play.card.id))).size !== 52) return [];
  const own = tricks.map(trick => trick.cards.find(play => play.seat === "You")?.card);
  if (own.some(card => !card)) return [];
  return tricks.flatMap((trick, index) => {
    const playerHand = own.slice(index) as Card[], currentTrick = trick.cards.slice(0, trick.cards.findIndex(play => play.seat === "You"));
    const position = { playerHand, currentTrick, completedTricks: tricks.slice(0, index), trickNumber: index + 1, legalCardIds: [] as string[] };
    position.legalCardIds = legalHeartsCards(playerHand, currentTrick[0]?.card.suit, index === 0, heartsHaveBeenBroken(position)).map(card => card.id);
    const moment = heartsDecisionMoment(position, own[index]!.id, session.scores);
    return moment ? [{ ...moment, cards: trick.cards }] : [];
  });
}

export const heartsOwnPenalty = (choice: Choice) => choice.winner.seat === "You" ? choice.points : 0;
export function heartsPreferredDecision(moments: HeartsDecisionMoment[]) {
  const priority = (moment: HeartsDecisionMoment) => moment.kind === "match-pressure" ? -1 : moment.kind === "moon" ? 0
    : (moment.kind === "queen" || moment.kind === "avoid") && heartsOwnPenalty(moment.actual) > heartsOwnPenalty(moment.alternative) ? moment.kind === "queen" ? 1 : 2
    : moment.kind === "discard" ? 3 : 4;
  return [...moments].sort((a, b) => priority(a) - priority(b) || a.number - b.number)[0];
}
