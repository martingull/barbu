import { trickWinner } from "../domain/trickTakingRules";
import type { Suit, TableCard } from "../domain/types";
import { drillTableCards, type DrillStep } from "./drillDecision";

type TrickOutcome = { winner: TableCard; cards: TableCard[] };
type Summary = NonNullable<DrillStep["contextSummary"]>;

// Only reveal a winner after a legal choice that completes the displayed trick.
export function withTrickOutcomeSummary<T extends DrillStep>(step: T,
  summary?: (outcome?: TrickOutcome) => Summary, trump?: Suit): T {
  const outcomes = step.trick.hand.flatMap(card => {
    if (step.choiceMode || !step.trick.legalCardIds.includes(card.id)) return [];
    const cards = drillTableCards(step, card);
    const winner = cards.length === 4 ? trickWinner(cards, trump) : undefined;
    return winner ? [{ id: card.id, outcome: { winner, cards } }] : [];
  });
  return { ...step, ...(summary ? { contextSummary: summary(),
    contextSummaryAfterByCard: Object.fromEntries(outcomes.map(({ id, outcome }) => [id, summary(outcome)])) } : {}),
    winningCardByChoice: Object.fromEntries(outcomes.map(({ id, outcome }) => [id, outcome.winner.card.id])) };
}
