<script lang="ts">
  import { bridgeCompletedReview, type BridgeBoardReview } from "../../domain/bridgeDecisionReview";
  import type { BridgeSession } from "../../domain/bridgeSession";
  import { bridgeDefinitionFor } from "../../games/bridge";
  import { guidedLessonRecommendation } from "../guidedHandFeature";
  import IndependentHandReview from "../../components/IndependentHandReview.svelte";
  import BridgeBoardReviewView from "./BridgeBoardReview.svelte";
  import { bridgeBoardRecommendation } from "./bridgeGuidance";
  let { session, onLesson }: { session: BridgeSession; onLesson?: (action: string) => void } = $props();
  function recommendationFor(review: BridgeBoardReview) {
    return guidedLessonRecommendation(bridgeDefinitionFor(session.biddingSystem).learnSteps, bridgeBoardRecommendation(session, review), onLesson);
  }
</script>

<IndependentHandReview loadReview={() => bridgeCompletedReview(session)} {recommendationFor}>
  {#snippet recap(review)}
    <BridgeBoardReviewView {session} {review} />
  {/snippet}
</IndependentHandReview>
