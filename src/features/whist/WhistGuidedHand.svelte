<script lang="ts">
  import { untrack } from "svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { createWhistGuidedSession, transitionWhistGuidedSession } from "../../domain/whistGuidedSession";
  import WhistHandView from "./WhistHandView.svelte";
  import { whistDef } from "../../games/whist";
  import { whistLearningPosition } from "../../domain/whistLearning";
  import { whistCompletedDecisions } from "../../domain/whistDecisionReview";
  import { whistGuidedRecommendation } from "./whistGuidance";
  let { seed, onBack, onIndependentPlay, onLesson }: {
    seed: number; onBack: () => void; onIndependentPlay: () => void; onLesson: (action: string) => void;
  } = $props();
  const feature = untrack(() => {
    const openingSeed = seed;
    return createGuidedHandFeature(openingSeed, { create: createWhistGuidedSession,
      transition: transitionWhistGuidedSession, replay: () => createWhistGuidedSession(openingSeed) });
  });
  let { session, example } = $derived($feature.session);
  let decisions = $derived(whistCompletedDecisions(session));
  let recommendation = $derived(guidedLessonRecommendation(whistDef.learnSteps,
    whistGuidedRecommendation(session.fullHand.completedTricks, whistLearningPosition(session.fullHand).trump, example, decisions), onLesson));
</script>

<WhistHandView {session} selectedCardId={$feature.selectedCardId} error={$feature.error}
  guided {onBack} {recommendation} {decisions} onSelect={feature.select}
  onPlay={() => feature.dispatch({ type: "play-card", cardId: $feature.selectedCardId })}
  onNextTrick={() => feature.dispatch({ type: "next-trick" })} onNextHand={onIndependentPlay} onReplay={feature.replay} />
