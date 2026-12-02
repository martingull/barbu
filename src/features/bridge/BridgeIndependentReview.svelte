<script lang="ts">
  import { bridgeCompletedReview, type BridgeBoardReview } from "../../domain/bridgeDecisionReview";
  import type { BridgeSession } from "../../domain/bridgeSession";
  import { bridgeDefinitionFor } from "../../games/bridge";
  import { guidedLessonRecommendation } from "../guidedHandFeature";
  import GuidedPracticeLink from "../../components/GuidedPracticeLink.svelte";
  import BridgeBoardReviewView from "./BridgeBoardReview.svelte";
  import { bridgeBoardRecommendation } from "./bridgeGuidance";
  let { session, onLesson }: { session: BridgeSession; onLesson?: (action: string) => void } = $props();
  let opened = $state(false);
  let review = $state<BridgeBoardReview | null>(null);
  let recommendation = $derived(review && guidedLessonRecommendation(bridgeDefinitionFor(session.biddingSystem).learnSteps, bridgeBoardRecommendation(session, review), onLesson));
  function toggle() {
    if (!opened && review === null) review = bridgeCompletedReview(session);
    opened = !opened;
  }
</script>

<button class="secondary-action" aria-expanded={opened} onclick={toggle} type="button">{opened ? "Hide decision review" : "Review your decisions"}</button>
{#if opened && review}
  <BridgeBoardReviewView {session} {review} />
  {#if recommendation}<GuidedPracticeLink {recommendation} />{/if}
{/if}
