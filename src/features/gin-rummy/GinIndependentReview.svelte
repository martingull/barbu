<script lang="ts">
  import { ginIndependentMoments, type GinGuidedMoment } from "../../domain/ginRummyLearning";
  import type { GinSession } from "../../domain/ginRummySession";
  import { ginDefinitionFor } from "../../games/ginRummy";
  import { guidedLessonRecommendation } from "../guidedHandFeature";
  import IndependentHandReview from "../../components/IndependentHandReview.svelte";
  import GinHandRecap from "./GinHandRecap.svelte";
  import { ginGuidedRecommendation } from "./ginGuidance";

  let { session, onLesson }: { session: GinSession; onLesson?: (action: string) => void } = $props();
  function recommendationFor(moments: GinGuidedMoment[]) {
    return session.hand.result && moments.length && onLesson
      ? guidedLessonRecommendation(ginDefinitionFor(session.settings).learnSteps,
        ginGuidedRecommendation({ session, moments, review: null }), onLesson)
      : undefined;
  }
</script>

<IndependentHandReview loadReview={() => ginIndependentMoments(session)} {recommendationFor}>
  {#snippet recap(moments)}
    {#if session.hand.result}<GinHandRecap {moments} result={session.hand.result} />{/if}
  {/snippet}
</IndependentHandReview>
