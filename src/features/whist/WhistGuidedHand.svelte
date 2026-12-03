<script lang="ts">
  import { untrack } from "svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { createWhistGuidedSession, transitionWhistGuidedSession } from "../../domain/whistGuidedSession";
  import WhistHandView from "./WhistHandView.svelte";
  import { whistDef } from "../../games/whist";
  import { whistLearningPosition } from "../../domain/whistLearning";
  import { whistCompletedDecisions } from "../../domain/whistDecisionReview";
  import { whistGuidedRecommendation } from "./whistGuidance";
  import { get } from "svelte/store";
  import { withWhistHaptics } from "./whistHaptics";
  import type { HapticFeedback } from "../hapticFeedback";
  let { seed, haptics, onBack, onIndependentPlay, onLesson }: {
    seed: number; haptics: HapticFeedback; onBack: () => void; onIndependentPlay: () => void; onLesson: (action: string) => void;
  } = $props();
  const feature = untrack(() => {
    const openingSeed = seed;
    return createGuidedHandFeature(openingSeed, { create: createWhistGuidedSession,
      transition: transitionWhistGuidedSession, replay: () => createWhistGuidedSession(openingSeed) });
  });
  const feedback = (action: () => void) => withWhistHaptics(haptics, () => {
    const state = get(feature);
    return { session: state.session.session, selectedCardId: state.selectedCardId };
  }, action);
  let { session, example } = $derived($feature.session);
  let decisions = $derived(whistCompletedDecisions(session));
  let recommendation = $derived(guidedLessonRecommendation(whistDef.learnSteps,
    whistGuidedRecommendation(session.fullHand.completedTricks, whistLearningPosition(session.fullHand).trump, example, decisions), onLesson));
</script>

<WhistHandView {session} selectedCardId={$feature.selectedCardId} error={$feature.error}
  guided {onBack} {recommendation} {decisions} onSelect={cardId => feedback(() => feature.select(cardId))}
  onPlay={() => feedback(() => feature.dispatch({ type: "play-card", cardId: $feature.selectedCardId }))}
  onNextTrick={() => feature.dispatch({ type: "next-trick" })} onNextHand={onIndependentPlay} onReplay={feature.replay} />
