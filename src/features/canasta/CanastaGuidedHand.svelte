<script lang="ts">
  import { untrack } from "svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { createCanastaGuidedSession, transitionCanastaGuidedSession, replayCanastaGuidedSession } from "../../domain/canastaLearning";
  import CanastaHandView from "./CanastaHandView.svelte";
  import { canastaDef } from "../../games/canasta";
  import { canastaGuidedRecommendation } from "./canastaGuidance";
  import { withCanastaHaptics } from "./canastaHaptics";
  import { get } from "svelte/store";
  import type { HapticFeedback } from "../hapticFeedback";
  let { seed, haptics, onBack, onIndependentPlay, onLesson }: {
    seed: number; onBack: () => void; onIndependentPlay: () => void; onLesson?: (action: string) => void;
    haptics: HapticFeedback;
  } = $props();
  const feature = untrack(() => createGuidedHandFeature(seed, {
    create: createCanastaGuidedSession, transition: transitionCanastaGuidedSession, replay: replayCanastaGuidedSession
  }));
  const recommendation = $derived(guidedLessonRecommendation(canastaDef.learnSteps,
    canastaGuidedRecommendation($feature.session.moments), onLesson));
</script>

<CanastaHandView session={$feature.session.session} error={$feature.error} guided={$feature.session} {recommendation} {haptics}
  onAction={action => {
    if (action.type === "next") return false;
    withCanastaHaptics(haptics, () => get(feature).session.session, () => feature.dispatch(action));
    return !$feature.error;
  }} onContinue={() => feature.dispatch({ type: "continue" })} {onBack}
  onReplay={feature.replay} onNext={onIndependentPlay} onNew={onIndependentPlay} />
