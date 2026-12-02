import { cardRank } from "./trickTakingRules";
import { trickLearningSelection } from "./trickTakingLearning";
import { legalSpadesCards, spadesHaveBeenBroken } from "./spadesRules";
import { spadesBidEstimate } from "./spadesBidding";
import { spadesBooksForSide, spadesScoreForSide, spadesTrickCounts, spadesPlayerSideSeats, spadesOpponentSideSeats, type SpadesScoreState } from "./spadesScoring";
import type { SpadesSession } from "./spadesSession";
import type { SpadesLearningPosition } from "./spadesLearning";
import type { Card, Seat, TableCard } from "./types";
import { standardDeck } from "./deck";

type Books = ReturnType<typeof spadesBooksForSide>;
type Outcome = { winner: Seat; own: Books; opponents: Books; nilBroken?: Seat; bagPenalty: number; opponentsSet: boolean };
export type SpadesDecisionMoment = {
  number: number; played: Card; kind: "nil" | "cover-nil" | "attack-nil" | "contract" | "bags" | "match-plan" | "save-trump" | "cheaper-win" | "counting";
  cards: TableCard[]; before: Books; actual?: Outcome; alternative?: Card; alternativeOutcome?: Outcome; outsideTrumps?: number;
};
export type SpadesHandReview = { bid: { hand: Card[]; estimate: ReturnType<typeof spadesBidEstimate>; chosen: number; total: number }; moments: SpadesDecisionMoment[] };

const ours = (seat: Seat) => spadesPlayerSideSeats.includes(seat);

// Last-seat comparisons change only the selected card. No later opponent cards
// or speculative continuation are used to grade a choice.
export function spadesDecisionMoment(position: SpadesLearningPosition, selectedId: string, carried: SpadesScoreState): SpadesDecisionMoment | undefined {
  if (!position.playStarted) return;
  const selected = trickLearningSelection(position, selectedId, "S");
  if (!selected) return;
  const { card, winner, last, playerLed } = selected;
  const { bids, playerHand, currentTrick, completedTricks } = position;
  const counts = spadesTrickCounts(completedTricks), before = spadesBooksForSide(counts, bids, spadesPlayerSideSeats);
  const number = completedTricks.length + 1;
  const base = { number, played: card, before, cards: [...currentTrick, { seat: "You" as const, card }] };
  const choices = playerHand.filter(other => other.id !== card.id && position.legalCardIds.includes(other.id))
    .sort((a, b) => cardRank(a) - cardRank(b) || a.id.localeCompare(b.id));
  if (!choices.length) return;
  if (last) {
    const outcome = (seat: Seat): Outcome => {
      const after = { ...counts, [seat]: counts[seat] + 1 };
      const opponents = spadesBooksForSide(after, bids, spadesOpponentSideSeats);
      return { winner: seat, own: spadesBooksForSide(after, bids, spadesPlayerSideSeats), opponents,
        nilBroken: bids[seat] === 0 && counts[seat] === 0 ? seat : undefined,
        bagPenalty: spadesScoreForSide(after, bids, spadesPlayerSideSeats, carried.playerSide).bagPenalty,
        opponentsSet: opponents.won + 13 - number < opponents.bid };
    };
    const actual = outcome(winner.seat);
    const alternatives = choices.map(other => ({ card: other, outcome: outcome(trickLearningSelection(position, other.id, "S")!.winner.seat) }));
    const compare = (kind: SpadesDecisionMoment["kind"], match: (other: Outcome, card: Card) => boolean) => {
      const alternative = alternatives.find(other => match(other.outcome, other.card));
      return alternative ? { ...base, kind, actual, alternative: alternative.card, alternativeOutcome: alternative.outcome } : undefined;
    };
    const nil = (seat: Seat) => compare(seat === "You" ? "nil" : seat === "Tutor" ? "cover-nil" : "attack-nil",
      other => (actual.nilBroken === seat) !== (other.nilBroken === seat));
    // Do not recommend breaking one's intact nil to cover another player's nil.
    const ownNil = nil("You");
    if (ownNil) return ownNil;
    const partnerNil = nil("Tutor");
    if (partnerNil) return partnerNil;
    for (const seat of spadesOpponentSideSeats) {
      const attack = nil(seat);
      if (attack) return attack;
    }
    const match = compare("match-plan", other => actual.bagPenalty !== other.bagPenalty || actual.opponentsSet !== other.opponentsSet);
    if (match) return match;
    if (before.won < before.bid) {
      const book = compare("contract", other => actual.own.won !== other.own.won);
      if (book) return book;
    } else {
      const bag = compare("bags", other => actual.own.extra !== other.own.extra);
      if (bag) return bag;
    }
    // Same partnership result, different use of strength. Do not compare a
    // positive bidder's book with a failed nil trick as if they were equivalent.
    const economy = (other: Outcome) => actual.own.won === other.own.won && actual.own.extra === other.own.extra;
    const saveTrump = compare("save-trump", (other, alternative) => economy(other) && ours(actual.winner) && ours(other.winner)
      && (card.suit === "S" && actual.winner === "You" && alternative.suit !== "S" && other.winner === "Tutor"
        || card.suit !== "S" && actual.winner === "Tutor" && alternative.suit === "S" && other.winner === "You"));
    if (saveTrump) return saveTrump;
    if (actual.winner === "You" && bids.You > 0 && before.won < before.bid) {
      const cheaper = compare("cheaper-win", (other, alternative) => other.winner === "You" && alternative.suit === card.suit && cardRank(alternative) < cardRank(card));
      if (cheaper) return cheaper;
    }
  }
  if (playerLed && card.suit === "S") {
    const known = new Set([...playerHand, ...completedTricks.flatMap(trick => trick.cards.map(play => play.card))].map(item => item.id));
    const outsideTrumps = standardDeck().filter(other => other.suit === "S" && !known.has(other.id)).length;
    if (outsideTrumps || choices.some(other => other.suit !== "S")) return { ...base, kind: "counting", outsideTrumps };
  }
}

export function spadesCompletedReview(session: SpadesSession): SpadesHandReview | undefined {
  const tricks = session.fullHand.completedTricks;
  if (!session.playStarted || session.fullHand.status !== "complete" || tricks.length !== 13 || tricks.some(trick => trick.cards.length !== 4)
    || new Set(tricks.flatMap(trick => trick.cards.map(play => play.card.id))).size !== 52) return;
  const own = tricks.map(trick => trick.cards.find(play => play.seat === "You")?.card);
  if (own.some(card => !card)) return;
  const hand = own as Card[];
  const moments = tricks.flatMap((trick, index) => {
    const playerHand = hand.slice(index), currentTrick = trick.cards.slice(0, trick.cards.findIndex(play => play.seat === "You"));
    const position = { playerHand, legalCardIds: [] as string[], currentTrick, completedTricks: tricks.slice(0, index), bids: session.bids, playStarted: true };
    position.legalCardIds = legalSpadesCards(playerHand, currentTrick[0]?.card.suit, spadesHaveBeenBroken(position)).map(card => card.id);
    const moment = spadesDecisionMoment(position, playerHand[0].id, session.bags);
    return moment ? [{ ...moment, cards: trick.cards }] : [];
  });
  return { bid: { hand, estimate: spadesBidEstimate(hand), chosen: session.bids.You, total: Object.values(session.bids).reduce((a, b) => a + b, 0) }, moments };
}

const priority = (moment: SpadesDecisionMoment) => moment.kind === "nil" || moment.kind === "cover-nil" ? moment.actual?.nilBroken && ours(moment.actual.nilBroken) ? 0 : 1
  : moment.kind === "match-plan" ? 2 : moment.kind === "attack-nil" || moment.kind === "contract" ? 3 : moment.kind === "bags" || moment.kind === "save-trump" ? 4 : 5;

export function spadesReviewMoments(moments: SpadesDecisionMoment[]) {
  const ranked = [...moments].sort((a, b) => priority(a) - priority(b) || a.number - b.number);
  const first = ranked[0], second = first && ranked.find(moment => moment.kind !== first.kind);
  return { preferred: first, cards: [first, second].filter((moment): moment is SpadesDecisionMoment => !!moment).sort((a, b) => a.number - b.number) };
}
