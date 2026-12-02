<script lang="ts">
  import { ginIndependentMoments, type GinGuidedMoment } from "../../domain/ginRummyLearning";
  import type { GinSession } from "../../domain/ginRummySession";
  import { ginDefinitionFor } from "../../games/ginRummy";
  import { guidedLessonRecommendation } from "../guidedHandFeature";
  import GuidedPracticeLink from "../../components/GuidedPracticeLink.svelte";
  import GinHandRecap from "./GinHandRecap.svelte";
  import { ginGuidedRecommendation } from "./ginGuidance";

  let { session, onLesson }: { session: GinSession; onLesson?: (action: string) => void } = $props();
  let opened = $state(false);
  let moments = $state<GinGuidedMoment[] | null>(null);
  let recommendation = $derived(moments?.length && onLesson
    ? guidedLessonRecommendation(ginDefinitionFor(session.settings).learnSteps,
      ginGuidedRecommendation({ session, moments, review: null }), onLesson)
    : undefined);

  function toggle() {
    if (!opened && moments === null) moments = ginIndependentMoments(session);
    opened = !opened;
  }
</script>

<button class="secondary-action" aria-expanded={opened} onclick={toggle} type="button">{opened ? "Hide decision review" : "Review your decisions"}</button>
{#if opened && moments && session.hand.result}
  <GinHandRecap {moments} result={session.hand.result} />
  {#if recommendation}<GuidedPracticeLink {recommendation} />{/if}
{/if}
