import { standardDeck } from "../../domain/deck";
import { bestMeldLayout, rummyMelds } from "../../domain/rummyMelds";
import type { Card } from "../../domain/types";
import { formatCardLabel } from "../../presentation/cardDisplay";
import type { FeedbackBreakdown } from "../learningPresentation";

export type GinComparison =
  | { kind: "connections"; pairs: [Card[], Card[]]; unavailable: Card[] }
  | { kind: "defence"; candidates: [Card, Card]; pickup: Card };

const labels = (cards: Card[]) => cards.map(formatCardLabel).join(", ");

export function ginPairCompletions(hand: Card[], pair: Card[], unavailable: Card[]) {
  const seen = new Set([...hand, ...pair, ...unavailable].map(card => card.id));
  return standardDeck().filter(card => !seen.has(card.id) && rummyMelds([...pair, card]).length > 0);
}

export function ginComparisonChoices(comparison: GinComparison) {
  return comparison.kind === "connections"
    ? [...comparison.pairs.map((pair, index) => ({ id: String(index), label: labels(pair) })), { id: "equal", label: "Equally many" }]
    : comparison.candidates.map(card => ({ id: card.id, label: `Discard ${formatCardLabel(card)}` }));
}

export function ginComparisonPrompt(comparison: GinComparison) {
  return comparison.kind === "connections"
    ? `Which of these two pairs has more possible cards to complete a meld? ${comparison.unavailable.length ? `You know ${labels(comparison.unavailable)} cannot be drawn from the stock. ` : ""}Exclude cards in your hand; unseen cards may still be with Barbu.`
    : `You drew from stock. Barbu took ${formatCardLabel(comparison.pickup)} last turn. Both offered discards leave equal deadwood. Which cannot form a meld directly with that pickup?`;
}

function comparisonRows(hand: Card[], comparison: GinComparison) {
  if (comparison.kind === "connections") {
    return comparison.pairs.map(pair => {
      const outs = ginPairCompletions(hand, pair, comparison.unavailable);
      return { label: labels(pair), count: outs.length, value: outs.length ? labels(outs) : "None" };
    });
  }
  return comparison.candidates.map(card => {
    const completions = ginPairCompletions(hand, [card, comparison.pickup], []);
    return { label: formatCardLabel(card), count: completions.length, value:
      `${bestMeldLayout(hand.filter(c => c.id !== card.id)).points} deadwood; ${completions.length ? `could combine with pickup via ${labels(completions)}` : "no direct three-card meld with pickup"}` };
  });
}

export function ginComparisonAnswer(hand: Card[], comparison: GinComparison, selected: string) {
  const [first, second] = comparisonRows(hand, comparison);
  if (comparison.kind === "connections") {
    const answer = first.count === second.count ? "equal" : first.count > second.count ? "0" : "1";
    return { good: selected === answer, text: `${first.label} has ${first.count} possible completions; ${second.label} has ${second.count}. These are possibilities, not guaranteed stock draws.` };
  }
  const [safer, riskier] = first.count < second.count ? comparison.candidates : [...comparison.candidates].reverse();
  return { good: selected === safer.id, text: `${formatCardLabel(safer)} has no direct meld connection to ${formatCardLabel(comparison.pickup)} here. ${formatCardLabel(riskier)} could help form a meld with it. Barbu's other cards remain unknown.` };
}

export function ginComparisonBreakdown(hand: Card[], comparison: GinComparison): FeedbackBreakdown {
  return { label: comparison.kind === "connections" ? "Possible meld completions" : "Discard comparison",
    rows: comparisonRows(hand, comparison).map(row => ({ label: row.label, value: row.value })) };
}
