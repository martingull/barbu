<script lang="ts">
  import { heartsCompletedDecisions, type HeartsDecisionMoment } from "../../domain/heartsDecisionReview";
  import type { HeartsSession } from "../../domain/heartsSession";
  import { heartsDef } from "../../games/hearts";
  import { guidedLessonRecommendation } from "../guidedHandFeature";
  import IndependentHandReview from "../../components/IndependentHandReview.svelte";
  import HeartsHandRecap from "./HeartsHandRecap.svelte";
  import { heartsHandRecommendation } from "./heartsGuidance";
  import { opponentProfilePresentation } from "../../presentation/opponentProfiles";
  let { session, onLesson }: { session: HeartsSession; onLesson?: (action: string) => void } = $props();
  function recommendationFor(decisions: HeartsDecisionMoment[]) {
    const suggestion = heartsHandRecommendation(session.fullHand.completedTricks, decisions);
    return suggestion ? guidedLessonRecommendation(heartsDef.learnSteps, suggestion, onLesson) : undefined;
  }
</script>

<IndependentHandReview loadReview={() => heartsCompletedDecisions(session)} {recommendationFor}>
  {#snippet recap(decisions)}
    <HeartsHandRecap tricks={session.fullHand.completedTricks} {decisions} opponent={opponentProfilePresentation(session.fullHand.heartsOpponentProfile).name} />
  {/snippet}
</IndependentHandReview>
