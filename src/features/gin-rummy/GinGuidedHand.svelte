<script lang="ts">
  import { untrack } from "svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { createGinGuidedSession, transitionGinGuidedSession, replayGinGuidedSession } from "../../domain/ginRummyLearning";
  import GinHandView from "./GinHandView.svelte";
  import { defaultGinSettings, type GinSettings } from "../../domain/ginRummyRules";
  import { ginGuidedRecommendation } from "./ginGuidance";
  import { ginDefinitionFor } from "../../games/ginRummy";
  import { get } from "svelte/store";
  import { withGinHaptics } from "./ginHaptics";
  import type { HapticFeedback } from "../hapticFeedback";

  let { seed, settings = defaultGinSettings, haptics, onBack, onIndependentPlay, onLesson }: {
    seed: number; settings?: GinSettings; haptics: HapticFeedback; onBack: () => void; onIndependentPlay: () => void; onLesson: (action: string) => void;
  } = $props();
  const feature = untrack(() => createGuidedHandFeature(seed, {
    create: seed => createGinGuidedSession(seed, settings), transition: transitionGinGuidedSession, replay: replayGinGuidedSession
  }));
  const feedback = (action: () => void) => withGinHaptics(haptics, () => {
    const state = get(feature);
    return { session: state.session.session, selectedCardId: state.selectedCardId };
  }, action);
  let recommendation = $derived(guidedLessonRecommendation(ginDefinitionFor(settings).learnSteps,
    ginGuidedRecommendation($feature.session), onLesson));
</script>

<GinHandView session={$feature.session.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
  guided={$feature.session} {recommendation} onSelect={id => feedback(() => feature.select(id))}
  onAction={action => { if (action.type !== "next") feedback(() => feature.dispatch(action)); }}
  onContinue={() => feature.dispatch({ type: "continue" })} {onBack}
  onReplay={feature.replay} onNext={onIndependentPlay} onNew={onIndependentPlay} />
