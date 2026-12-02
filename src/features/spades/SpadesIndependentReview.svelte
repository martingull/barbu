<script lang="ts">
  import { spadesCompletedReview, type SpadesHandReview } from "../../domain/spadesDecisionReview";
  import type { SpadesSession } from "../../domain/spadesSession";
  import { spadesDef } from "../../games/spades";
  import { guidedLessonRecommendation } from "../guidedHandFeature";
  import IndependentHandReview from "../../components/IndependentHandReview.svelte";
  import SpadesHandRecap from "./SpadesHandRecap.svelte";
  import { spadesHandRecommendation } from "./spadesGuidance";
  let { session, onLesson }: { session: SpadesSession; onLesson?: (action: string) => void } = $props();
  function recommendationFor(review: SpadesHandReview | undefined) {
    return guidedLessonRecommendation(spadesDef.learnSteps,
      spadesHandRecommendation(session.fullHand.completedTricks, session.bids, review), onLesson);
  }
</script>

<IndependentHandReview loadReview={() => spadesCompletedReview(session)} {recommendationFor}>
  {#snippet recap(review)}
    <SpadesHandRecap {session} {review} />
  {/snippet}
</IndependentHandReview>
