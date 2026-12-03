<script lang="ts">
  import { untrack } from "svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { createEuchreGuidedSession, transitionEuchreGuidedSession, replayEuchreGuidedSession } from "../../domain/euchreLearning";
  import { euchrePosition } from "../../domain/euchreSession";
  import { euchreCompletedDecisions } from "../../domain/euchreDecisionReview";
  import { euchreGuidedRecommendation } from "./euchreGuidance";
  import { euchreDef } from "../../games/euchre";
  import EuchreHandView from "./EuchreHandView.svelte";
  import { withEuchreHaptics } from "./euchreHaptics";
  import type { HapticFeedback } from "../hapticFeedback";
  import { get } from "svelte/store";
  let { seed, haptics, onBack, onIndependentPlay, onLesson, onSurfaceChange }: {
    haptics: HapticFeedback;
    onSurfaceChange: (fixed: boolean) => void;
    seed: number; onBack: () => void; onIndependentPlay: () => void; onLesson?: (action: string) => void;
  } = $props();
  const feature = untrack(() => createGuidedHandFeature(seed, {
    create: createEuchreGuidedSession, transition: transitionEuchreGuidedSession, replay: replayEuchreGuidedSession
  }));
  const feedback = (action: () => void) => withEuchreHaptics(haptics, () => {
    const state = get(feature);
    return { session: state.session.session, selectedCardId: state.selectedCardId };
  }, action);
  const recommendation = $derived(guidedLessonRecommendation(euchreDef.learnSteps,
    euchreGuidedRecommendation(euchrePosition($feature.session.session.hand, 2), euchreCompletedDecisions($feature.session.session)), onLesson));
  $effect(() => { onSurfaceChange(!["complete", "passed_out"].includes($feature.session.session.hand.phase)); });
</script>

<EuchreHandView session={$feature.session.session} selectedCardId={$feature.selectedCardId} error={$feature.error} guided {recommendation}
  onSelect={id => feedback(() => feature.select(id))} onAction={action => { if (action.type !== "next-hand") feedback(() => feature.dispatch(action)); }}
  {onBack} onNext={onIndependentPlay} onReplay={feature.replay} onNew={onIndependentPlay} />
