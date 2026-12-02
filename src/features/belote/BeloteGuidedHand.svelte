<script lang="ts">
  import { untrack } from "svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { belotePosition } from "../../domain/beloteSession";
  import { beloteCompletedDecisions } from "../../domain/beloteDecisionReview";
  import { beloteGuidedRecommendation } from "./beloteGuidance";
  import { beloteDef } from "../../games/belote";
  import { createBeloteGuidedSession, transitionBeloteGuidedSession, replayBeloteGuidedSession } from "../../domain/beloteLearning";
  import BeloteHandView from "./BeloteHandView.svelte";
  let { seed, onBack, onIndependentPlay, onLesson }: { seed: number; onBack: () => void; onIndependentPlay: () => void; onLesson?: (action: string) => void } = $props();
  const feature = untrack(() => createGuidedHandFeature(seed, { create: createBeloteGuidedSession, transition: transitionBeloteGuidedSession, replay: replayBeloteGuidedSession }));
  const recommendation = $derived(guidedLessonRecommendation(beloteDef.learnSteps,
    beloteGuidedRecommendation(belotePosition($feature.session.hand, 2), beloteCompletedDecisions($feature.session)), onLesson));
</script>
<BeloteHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error} guided {recommendation}
  onSelect={feature.select} onAction={feature.dispatch} {onBack} onNext={onIndependentPlay} onReplay={feature.replay} onNew={onIndependentPlay} />
