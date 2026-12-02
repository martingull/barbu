import { cardRank, legalCards } from "./trickTakingRules";
import { trickLearningSelection } from "./trickTakingLearning";
import { whistLearningPosition, whistLearningScore, whistOutsideSuit, type WhistLearningPosition } from "./whistLearning";
import type { Card, CompletedHandTrick, TableCard } from "./types";
import type { WhistSession } from "./whistSession";
import { whistOddTricksForSide, type WhistPartnershipTricks } from "./whistScoring";

export type WhistDecisionKind = "missed-win" | "cheaper-win" | "overtook-partner" | "preserved-partner" |
  "discarded-master" | "master-lead" | "trump-lead" | "score-pressure";
export type WhistDecisionMoment = {
  number: number; kind: WhistDecisionKind; played: Card; alternative?: Card; winner?: TableCard;
  outsideTrumps?: number; higherOutside?: boolean; score?: { actual: WhistPartnershipTricks; alternative?: WhistPartnershipTricks };
  cards: TableCard[];
};

const ourSide = (card: TableCard) => card.seat === "You" || card.seat === "Tutor";

// These comparisons use only the player's remaining cards and the prefix of the trick.
export function whistDecisionMoment(position: WhistLearningPosition, selectedId: string,
  scores: WhistPartnershipTricks): WhistDecisionMoment | undefined {
  const selected = trickLearningSelection(position, selectedId, position.trump);
  if (!selected) return;
  const { card, winner, last, playerLed, previousWinner } = selected;
  const base = { number: position.completedTricks.length + 1, played: card,
    cards: [...position.currentTrick, { seat: "You" as const, card }] };
  const choices = position.playerHand.filter(other => other.id !== card.id && position.legalCardIds.includes(other.id))
    .sort((a, b) => cardRank(a) - cardRank(b) || a.id.localeCompare(b.id));
  const outcome = (other: Card) => trickLearningSelection(position, other.id, position.trump)!.winner;
  const played = [...position.completedTricks.flatMap(trick => trick.cards), ...position.currentTrick].map(play => play.card);
  const outsideTrumps = whistOutsideSuit(position.playerHand, played, position.trump).length;
  const master = (other: Card) => !whistOutsideSuit(position.playerHand, played, other.suit).some(outside => cardRank(outside) > cardRank(other));
  if (last) {
    const winning = choices.find(other => ourSide(outcome(other)));
    const counts = whistLearningScore(position.completedTricks).tricks;
    const minimum = (own: boolean) => ({ playerSide: scores.playerSide + whistOddTricksForSide(counts.playerSide + Number(own)),
      opponentSide: scores.opponentSide + whistOddTricksForSide(counts.opponentSide + Number(!own)) });
    const actual = minimum(ourSide(winner));
    const alternativeScore = winning && !ourSide(winner) ? minimum(true) : undefined;
    if (Math.max(scores.playerSide + whistOddTricksForSide(counts.playerSide), scores.opponentSide + whistOddTricksForSide(counts.opponentSide)) < 5 &&
      (ourSide(winner) && actual.playerSide >= 5 || alternativeScore && (alternativeScore.playerSide >= 5 || actual.opponentSide >= 5))) {
      return { ...base, kind: "score-pressure", winner, alternative: alternativeScore ? winning : undefined,
        score: { actual, alternative: alternativeScore } };
    }
    if (!ourSide(winner) && winning) return { ...base, kind: "missed-win", winner, alternative: winning };
    if (previousWinner?.seat === "Tutor" && winner.seat === "You") {
      const preserve = choices.find(other => outcome(other).seat === "Tutor" && (other.suit === card.suit || card.suit === position.trump));
      if (preserve) return { ...base, kind: "overtook-partner", winner, alternative: preserve };
    }
    if (winner.seat === "You") {
      const cheaper = choices.find(other => other.suit === card.suit && cardRank(other) < cardRank(card) && outcome(other).seat === "You");
      if (cheaper) return { ...base, kind: "cheaper-win", winner, alternative: cheaper };
    }
    if (winner.seat === "Tutor") {
      const discard = card.suit !== selected.lead.card.suit && card.suit !== position.trump && master(card)
        ? choices.find(other => other.suit !== position.trump && !master(other) && outcome(other).seat === "Tutor") : undefined;
      if (discard) return { ...base, kind: "discarded-master", winner, alternative: discard, outsideTrumps };
      const spent = choices.find(other => outcome(other).seat === "You");
      if (spent) return { ...base, kind: "preserved-partner", winner, alternative: spent };
    }
  }
  if (playerLed && choices.length) {
    if (card.suit === position.trump && (outsideTrumps || choices.some(other => other.suit !== position.trump))) {
      return { ...base, kind: "trump-lead", outsideTrumps, higherOutside: !master(card) };
    }
    if (master(card)) return { ...base, kind: "master-lead", outsideTrumps };
  }
}

// Recover the player's decision-time hand from their own recorded cards, not from
// opponent hands or a rerun of the current computer policy.
export function whistCompletedDecisions(session: WhistSession): WhistDecisionMoment[] {
  const { fullHand: hand, scores } = session;
  const tricks = hand.completedTricks;
  if (hand.status !== "complete" || tricks.length !== 13 || tricks.some(trick => trick.cards.length !== 4)) return [];
  const own = tricks.map(trick => trick.cards.find(play => play.seat === "You")?.card);
  if (own.some(card => !card) || new Set(tricks.flatMap(trick => trick.cards.map(play => play.card.id))).size !== 52) return [];
  const original = whistLearningPosition(hand);
  return tricks.flatMap((trick, index) => {
    const playerHand = own.slice(index) as Card[];
    const currentTrick = trick.cards.slice(0, trick.cards.findIndex(play => play.seat === "You"));
    const position = { ...original, playerHand, currentTrick, completedTricks: tricks.slice(0, index),
      legalCardIds: legalCards(playerHand, currentTrick[0]?.card.suit).map(card => card.id) };
    const moment = whistDecisionMoment(position, playerHand[0].id, scores);
    return moment ? [{ ...moment, cards: trick.cards }] : [];
  });
}

const priority = (moment: WhistDecisionMoment) => moment.kind === "score-pressure" && moment.alternative ? 0
    : moment.kind === "missed-win" ? 1 : moment.kind === "cheaper-win" || moment.kind === "overtook-partner" || moment.kind === "discarded-master" ? 2
    : moment.kind === "score-pressure" ? 3 : 4;
const rankedDecisions = (moments: WhistDecisionMoment[]) => [...moments].sort((a, b) => priority(a) - priority(b) || a.number - b.number);
export const whistPreferredDecision = (moments: WhistDecisionMoment[]) => rankedDecisions(moments)[0];

export function whistDecisionReview(moments: WhistDecisionMoment[]): WhistDecisionMoment[] {
  const ranked = rankedDecisions(moments);
  const selected = [ranked[0], ranked.find(moment => !moment.alternative || moment.kind === "preserved-partner"),
    ranked.find(moment => moment.kind === "score-pressure")].filter((moment): moment is WhistDecisionMoment => !!moment);
  for (const moment of ranked) {
    if (new Set(selected).size >= 3) break;
    if (!selected.some(item => item.kind === moment.kind)) selected.push(moment);
  }
  return [...new Set(selected)].slice(0, 3).sort((a, b) => a.number - b.number);
}
