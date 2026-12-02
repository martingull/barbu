<script lang="ts">
  import { untrack } from "svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { createEuchreGuidedSession, transitionEuchreGuidedSession, replayEuchreGuidedSession } from "../../domain/euchreLearning";
  import { euchrePosition } from "../../domain/euchreSession";
  import { euchreCompletedDecisions } from "../../domain/euchreDecisionReview";
  import { euchreGuidedRecommendation } from "./euchreGuidance";
  import { euchreDef } from "../../games/euchre";
  import EuchreHandView from "./EuchreHandView.svelte";
  let { seed, onBack, onIndependentPlay, onLesson }: {
    seed: number; onBack: () => void; onIndependentPlay: () => void; onLesson?: (action: string) => void;
  } = $props();
  const feature = untrack(() => createGuidedHandFeature(seed, {
    create: createEuchreGuidedSession, transition: transitionEuchreGuidedSession, replay: replayEuchreGuidedSession
  }));
  const recommendation = $derived(guidedLessonRecommendation(euchreDef.learnSteps,
    euchreGuidedRecommendation(euchrePosition($feature.session.session.hand, 2), euchreCompletedDecisions($feature.session.session)), onLesson));
</script>

<EuchreHandView session={$feature.session.session} selectedCardId={$feature.selectedCardId} error={$feature.error} guided {recommendation}
  onSelect={feature.select} onAction={action => { if (action.type !== "next-hand") feature.dispatch(action); }}
  {onBack} onNext={onIndependentPlay} onReplay={feature.replay} onNew={onIndependentPlay} />
