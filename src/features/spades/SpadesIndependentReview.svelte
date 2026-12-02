<script lang="ts">
  import { spadesCompletedReview, type SpadesHandReview } from "../../domain/spadesDecisionReview";
  import type { SpadesSession } from "../../domain/spadesSession";
  import { spadesDef } from "../../games/spades";
  import { guidedLessonRecommendation } from "../guidedHandFeature";
  import GuidedPracticeLink from "../../components/GuidedPracticeLink.svelte";
  import SpadesHandRecap from "./SpadesHandRecap.svelte";
  import { spadesHandRecommendation } from "./spadesGuidance";
  let { session, onLesson }: { session: SpadesSession; onLesson?: (action: string) => void } = $props();
  let opened = $state(false);
  let review = $state<SpadesHandReview | undefined>();
  let recommendation = $derived(guidedLessonRecommendation(spadesDef.learnSteps,
    spadesHandRecommendation(session.fullHand.completedTricks, session.bids, review), onLesson));
  function toggle() {
    if (!opened && !review) review = spadesCompletedReview(session);
    opened = !opened;
  }
</script>

<button class="secondary-action" aria-expanded={opened} onclick={toggle} type="button">{opened ? "Hide decision review" : "Review your decisions"}</button>
{#if opened}
  <SpadesHandRecap {session} {review} />
  {#if recommendation}<GuidedPracticeLink {recommendation} />{/if}
{/if}
