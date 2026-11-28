<script lang="ts">
  import { untrack } from "svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { createCanastaGuidedSession, transitionCanastaGuidedSession, replayCanastaGuidedSession } from "../../domain/canastaLearning";
  import CanastaHandView from "./CanastaHandView.svelte";
  import { canastaDef } from "../../games/canasta";
  import { canastaGuidedRecommendation } from "./canastaGuidance";
  let { seed, onBack, onIndependentPlay, onLesson }: {
    seed: number; onBack: () => void; onIndependentPlay: () => void; onLesson?: (action: string) => void;
  } = $props();
  const feature = untrack(() => createGuidedHandFeature(seed, {
    create: createCanastaGuidedSession, transition: transitionCanastaGuidedSession, replay: replayCanastaGuidedSession
  }));
  const recommendation = $derived(guidedLessonRecommendation(canastaDef.learnSteps,
    canastaGuidedRecommendation($feature.session.moments), onLesson));
</script>

<CanastaHandView session={$feature.session.session} error={$feature.error} guided={$feature.session} {recommendation}
  onAction={action => {
    if (action.type === "next") return false;
    feature.dispatch(action);
    return !$feature.error;
  }} onContinue={() => feature.dispatch({ type: "continue" })} {onBack}
  onReplay={feature.replay} onNext={onIndependentPlay} onNew={onIndependentPlay} />
