<script lang="ts">
  import GuidedTrickRecap from "../../components/GuidedTrickRecap.svelte";
  import { heartsLearningRecap } from "../../domain/heartsLearning";
  import type { CompletedHandTrick } from "../../domain/types";
  import { heartsDecisionCopy, heartsGuidedReview } from "./heartsGuidance";
  import { heartsPreferredDecision, type HeartsDecisionMoment } from "../../domain/heartsDecisionReview";

  let { tricks, decisions = [], preferredNumber, opponent = "Barbu" }: { tricks: CompletedHandTrick[]; decisions?: HeartsDecisionMoment[]; preferredNumber?: number; opponent?: string } = $props();
  let selected = $derived(decisions.find(moment => moment.number === preferredNumber) ?? heartsPreferredDecision(decisions));
  let factual = $derived(heartsLearningRecap(tricks).map(moment => {
    const review = heartsGuidedReview(moment.trick, false, opponent)!;
    return { number: moment.number, title: moment.facts.queen ? "Q♠" : moment.facts.hearts ? "Heart points" : "Your off-suit discard",
      summary: `${review.scoring} ${review.choice}`, explanation: review.winning, cards: moment.trick.cards };
  }));
  let moments = $derived.by(() => {
    if (!selected) return factual;
    const copy = heartsDecisionCopy(selected, opponent);
    const result = heartsGuidedReview(tricks[selected.number - 1], false, opponent)!;
    const actual = { number: selected.number, title: copy.title, summary: `${result.scoring} ${copy.summary}`, explanation: result.winning, cards: selected.cards };
    const rest = factual.filter(moment => moment.number !== actual.number).sort((a, b) =>
      Number(tricks[b.number - 1].cards.some(play => play.card.id === "QS")) - Number(tricks[a.number - 1].cards.some(play => play.card.id === "QS")));
    return [actual, ...rest.slice(0, 2)].sort((a, b) => a.number - b.number);
  });
</script>

<GuidedTrickRecap {moments} seatLabels={{ Tutor: opponent }} />
