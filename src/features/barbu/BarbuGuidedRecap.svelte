<script lang="ts">
  import GuidedTrickRecap from "../../components/GuidedTrickRecap.svelte";
  import FeedbackBreakdown from "../../components/FeedbackBreakdown.svelte";
  import { barbuLearningPosition, barbuLearningRecap } from "../../domain/barbuLearning";
  import { contractRunScore } from "../../domain/contractScoring";
  import { barbuDecisionCopy, barbuGuidedReview } from "./barbuGuidance";
  import { barbuPreferredDecision, type BarbuDecisionMoment } from "../../domain/barbuDecisionReview";
  import { formatSignedScore } from "../../presentation/scorePresentation";
  import type { FullHandState } from "../../domain/types";
  let { hand, decisions = [], showScore = true }: { hand: FullHandState; decisions?: BarbuDecisionMoment[]; showScore?: boolean } = $props();
  let position = $derived(barbuLearningPosition(hand));
  let preferred = $derived(barbuPreferredDecision(decisions));
  let moments = $derived([...new Set([
    ...(preferred ? [preferred.number] : []),
    ...(hand.contract === "No Last Two" ? [12] : []),
    ...barbuLearningRecap(position).map(moment => moment.number)
  ])].slice(0, 3).map(number => {
    const moment = { number, trick: hand.completedTricks[number - 1] };
    const review = barbuGuidedReview(position, moment.number)!;
    if (preferred?.number === number) {
      const copy = barbuDecisionCopy(preferred);
      return { number, title: copy.title, summary: copy.summary, explanation: `${review.winning} ${review.choice}`, cards: moment.trick.cards };
    }
    return { number: moment.number, title: moment.number === 1 ? "Opening trick" : moment.number === 13 ? "Final trick"
      : hand.contract === "No Last Two" ? "First penalty trick" : hand.contract === "Hearts Trumps" ? "Reward collected" : "Penalty collected", summary: review.scoring,
      explanation: `${review.winning} ${review.choice}`, cards: moment.trick.cards };
  }));
</script>

{#if showScore}<FeedbackBreakdown breakdown={{ label: "Contract scoring", rows: [
  { label: "Your tricks", value: String(hand.completedTricks.filter(trick => trick.winner === "You").length) },
  { label: hand.contract === "Hearts Trumps" ? "Reward points" : "Penalty points", value: String(hand.playerPenalty) },
  { label: "Contract score", value: formatSignedScore(contractRunScore(hand.contract, hand.playerPenalty)) },
  { label: "In Play", value: "The seven-contract training session combines contract scores." }
] }} />{/if}
<GuidedTrickRecap {moments} />
