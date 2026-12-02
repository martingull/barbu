<script lang="ts">
  import { heartsCompletedDecisions, type HeartsDecisionMoment } from "../../domain/heartsDecisionReview";
  import type { HeartsSession } from "../../domain/heartsSession";
  import { heartsDef } from "../../games/hearts";
  import { guidedLessonRecommendation } from "../guidedHandFeature";
  import GuidedPracticeLink from "../../components/GuidedPracticeLink.svelte";
  import HeartsHandRecap from "./HeartsHandRecap.svelte";
  import { heartsHandRecommendation } from "./heartsGuidance";
  let { session, onLesson }: { session: HeartsSession; onLesson?: (action: string) => void } = $props();
  let opened = $state(false);
  let decisions = $state<HeartsDecisionMoment[] | null>(null);
  let suggestion = $derived(decisions && heartsHandRecommendation(session.fullHand.completedTricks, decisions));
  let recommendation = $derived(suggestion ? guidedLessonRecommendation(heartsDef.learnSteps, suggestion, onLesson) : undefined);
  function toggle() {
    if (!opened && decisions === null) decisions = heartsCompletedDecisions(session);
    opened = !opened;
  }
</script>

<button class="secondary-action" aria-expanded={opened} onclick={toggle} type="button">{opened ? "Hide decision review" : "Review your decisions"}</button>
{#if opened && decisions}
  <HeartsHandRecap tricks={session.fullHand.completedTricks} {decisions} />
  {#if recommendation}<GuidedPracticeLink {recommendation} />{/if}
{/if}
