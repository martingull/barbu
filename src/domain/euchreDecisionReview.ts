import { euchreCardRank, euchreEffectiveSuit, euchreSide, euchreTrickWinner, legalEuchreCards, type EuchreContract, type EuchrePlay, type EuchreSeat } from "./euchreRules";
import { completedOwnTrickPositions } from "./trickTakingLearning";
import type { EuchreSession } from "./euchreSession";
import type { Card } from "./types";

type Choice = { card: Card; winner: EuchreSeat };
export type EuchreDecisionMoment = { kind: "win-enough" | "partner" | "score"; number: number; actual: Choice; alternative: Choice;
  cards: EuchrePlay[]; makerTricksBefore: number; makerSide: 0 | 1 };

export function euchreDecisionMoment(hand: Card[], prefix: EuchrePlay[], contract: EuchreContract, inactive: EuchreSeat | null,
  cardId: string, number: number, makerTricksBefore: number): EuchreDecisionMoment | undefined {
  if (inactive === 2 || prefix.length !== (inactive === null ? 3 : 2) || prefix.some(play => play.seat === 2 || play.seat === inactive)) return;
  const trump = contract.trump;
  const choices = legalEuchreCards(hand, prefix, trump).map(card => ({
    card, winner: euchreTrickWinner([...prefix, { seat: 2, card }], trump)!
  })).sort((a,b) => euchreCardRank(a.card, trump) - euchreCardRank(b.card, trump) || a.card.id.localeCompare(b.card.id));
  const actual = choices.find(choice => choice.card.id === cardId);
  if (!actual) return;
  const alternatives = choices.filter(choice => choice.card.id !== cardId), makerSide = euchreSide(contract.maker);
  const make = (kind: EuchreDecisionMoment["kind"], alternative: Choice): EuchreDecisionMoment =>
    ({ kind, number, actual, alternative, makerSide, makerTricksBefore, cards: [...prefix, { seat: 2, card: actual.card }] });
  if (euchreSide(actual.winner) !== 0) {
    const win = alternatives.find(choice => euchreSide(choice.winner) === 0);
    const defenders = number - 1 - makerTricksBefore;
    if (win) return make(makerTricksBefore === 2 || defenders === 2 || number >= 3 && (makerTricksBefore === 0 || defenders === 0) ? "score" : "win-enough", win);
  }
  if (actual.winner === 2) {
    const preserve = alternatives.find(choice => choice.winner === 0 && euchreEffectiveSuit(actual.card, trump) === trump && euchreEffectiveSuit(choice.card, trump) !== trump);
    if (preserve) return make("partner", preserve);
    const cheap = alternatives.find(choice => choice.winner === 2 && euchreEffectiveSuit(choice.card, trump) === euchreEffectiveSuit(actual.card, trump) && euchreCardRank(choice.card, trump) < euchreCardRank(actual.card, trump));
    if (cheap) return make("win-enough", cheap);
  }
}

export function euchreCompletedDecisions(session: EuchreSession) {
  const hand = session.hand;
  if (hand.phase !== "complete" || !hand.contract || hand.inactiveSeat === 2) return [];
  const contract = hand.contract;
  return completedOwnTrickPositions(hand.completedTricks, 2 as EuchreSeat, 5, hand.inactiveSeat === null ? 4 : 3).flatMap(position => {
    const makers = hand.completedTricks.slice(0, position.number - 1).filter(trick => euchreSide(trick.winner) === euchreSide(contract.maker)).length;
    const moment = euchreDecisionMoment(position.hand, position.prefix, contract, hand.inactiveSeat, position.played.id, position.number, makers);
    return moment ? [moment] : [];
  });
}
export function euchrePreferredDecision(moments: EuchreDecisionMoment[]) {
  const priority = (moment: EuchreDecisionMoment) => moment.kind === "score" ? 0 : euchreSide(moment.actual.winner) !== euchreSide(moment.alternative.winner) ? 1 : 2;
  return [...moments].sort((a,b) => priority(a) - priority(b) || a.number - b.number)[0];
}
