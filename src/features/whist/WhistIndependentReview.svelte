<script lang="ts">
  import { whistCompletedDecisions, type WhistDecisionMoment } from "../../domain/whistDecisionReview";
  import { whistLearningPosition } from "../../domain/whistLearning";
  import type { WhistSession } from "../../domain/whistSession";
  import { whistDef } from "../../games/whist";
  import { guidedLessonRecommendation } from "../guidedHandFeature";
  import IndependentHandReview from "../../components/IndependentHandReview.svelte";
  import WhistDecisionRecap from "./WhistDecisionRecap.svelte";
  import { whistGuidedRecommendation } from "./whistGuidance";

  let { session, onLesson }: { session: WhistSession; onLesson?: (action: string) => void } = $props();
  function recommendationFor(decisions: WhistDecisionMoment[]) {
    return guidedLessonRecommendation(whistDef.learnSteps,
      whistGuidedRecommendation(session.fullHand.completedTricks, whistLearningPosition(session.fullHand).trump, undefined, decisions), onLesson);
  }
</script>

<IndependentHandReview loadReview={() => whistCompletedDecisions(session)} {recommendationFor}>
  {#snippet recap(decisions)}
    <WhistDecisionRecap hand={session.fullHand} {decisions} />
  {/snippet}
</IndependentHandReview>
