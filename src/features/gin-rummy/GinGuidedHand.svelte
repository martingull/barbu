<script lang="ts">
  import { untrack } from "svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { createGinGuidedSession, transitionGinGuidedSession, replayGinGuidedSession } from "../../domain/ginRummyLearning";
  import GinHandView from "./GinHandView.svelte";
  import { defaultGinSettings, type GinSettings } from "../../domain/ginRummyRules";
  import { ginGuidedRecommendation } from "./ginGuidance";
  import { ginDefinitionFor } from "../../games/ginRummy";

  let { seed, settings = defaultGinSettings, onBack, onIndependentPlay, onLesson }: {
    seed: number; settings?: GinSettings; onBack: () => void; onIndependentPlay: () => void; onLesson: (action: string) => void;
  } = $props();
  const feature = untrack(() => createGuidedHandFeature(seed, {
    create: seed => createGinGuidedSession(seed, settings), transition: transitionGinGuidedSession, replay: replayGinGuidedSession
  }));
  let recommendation = $derived(guidedLessonRecommendation(ginDefinitionFor(settings).learnSteps,
    ginGuidedRecommendation($feature.session), onLesson));
</script>

<GinHandView session={$feature.session.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
  guided={$feature.session} {recommendation} onSelect={feature.select}
  onAction={action => { if (action.type !== "next") feature.dispatch(action); }}
  onContinue={() => feature.dispatch({ type: "continue" })} {onBack}
  onReplay={feature.replay} onNext={onIndependentPlay} onNew={onIndependentPlay} />
