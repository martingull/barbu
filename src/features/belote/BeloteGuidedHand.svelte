<script lang="ts">
  import { untrack } from "svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { belotePosition } from "../../domain/beloteSession";
  import { beloteCompletedDecisions } from "../../domain/beloteDecisionReview";
  import { beloteGuidedRecommendation } from "./beloteGuidance";
  import { beloteDef } from "../../games/belote";
  import { createBeloteGuidedSession, transitionBeloteGuidedSession, replayBeloteGuidedSession } from "../../domain/beloteLearning";
  import BeloteHandView from "./BeloteHandView.svelte";
  import { get } from "svelte/store";
  import { withBeloteHaptics } from "./beloteHaptics";
  import type { HapticFeedback } from "../hapticFeedback";
  let { seed, haptics, onBack, onIndependentPlay, onLesson, onSurfaceChange }: {
    seed: number; haptics: HapticFeedback; onBack: () => void; onIndependentPlay: () => void; onLesson?: (action: string) => void;
    onSurfaceChange: (fixed: boolean) => void;
  } = $props();
  const feature = untrack(() => createGuidedHandFeature(seed, { create: createBeloteGuidedSession, transition: transitionBeloteGuidedSession, replay: replayBeloteGuidedSession }));
  const feedback = (action: () => void) => withBeloteHaptics(haptics, () => get(feature), action);
  const recommendation = $derived(guidedLessonRecommendation(beloteDef.learnSteps,
    beloteGuidedRecommendation(belotePosition($feature.session.hand, 2), beloteCompletedDecisions($feature.session)), onLesson));
  $effect(() => { onSurfaceChange(!["complete", "passed_out"].includes($feature.session.hand.phase)); });
</script>
<BeloteHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error} guided {recommendation}
  onSelect={id => feedback(() => feature.select(id))} onAction={action => feedback(() => feature.dispatch(action))}
  {onBack} onNext={onIndependentPlay} onReplay={feature.replay} onNew={onIndependentPlay} />
