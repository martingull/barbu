<script lang="ts">
  import { partnershipSeatLabels } from "../../presentation/cardDisplay";
  import GuidedTrickRecap from "../../components/GuidedTrickRecap.svelte";
  import { whistDecisionReview, type WhistDecisionMoment } from "../../domain/whistDecisionReview";
  import { whistLearningPosition, whistLearningRecap } from "../../domain/whistLearning";
  import type { FullHandState } from "../../domain/types";
  import { whistDecisionCopy, whistGuidedReview } from "./whistGuidance";

  let { hand, decisions }: { hand: FullHandState; decisions: WhistDecisionMoment[] } = $props();
  let trump = $derived(whistLearningPosition(hand).trump);
  let moments = $derived(decisions.length ? whistDecisionReview(decisions).map(moment => {
    const copy = whistDecisionCopy(moment);
    const review = whistGuidedReview(hand.completedTricks.slice(0, moment.number), trump)!;
    return { number: moment.number, title: copy.title, summary: copy.summary, explanation: `${review.winning} ${review.scoring}`, cards: moment.cards };
  }) : whistLearningRecap(hand.completedTricks, trump).map(moment => {
    const review = whistGuidedReview(hand.completedTricks.slice(0, moment.number), trump)!;
    return { number: moment.number, title: moment.kind === "first-point" ? "First odd trick" : moment.kind === "trump" ? "Trump wins" : "Last trick",
      summary: review.scoring, explanation: `${review.winning} ${review.choice}`, cards: moment.trick.cards };
  }));
</script>

<GuidedTrickRecap seatLabels={partnershipSeatLabels} {moments} />
