<script lang="ts">
  import { untrack } from "svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { createWhistSession, transitionWhistSession } from "../../domain/whistSession";
  import WhistHandView from "./WhistHandView.svelte";
  import { whistDef } from "../../games/whist";
  import { whistLearningPosition } from "../../domain/whistLearning";
  import { whistGuidedRecommendation } from "./whistGuidance";
  let { seed, onBack, onIndependentPlay, onLesson }: {
    seed: number; onBack: () => void; onIndependentPlay: () => void; onLesson: (action: string) => void;
  } = $props();
  const feature = untrack(() => {
    const openingSeed = seed;
    return createGuidedHandFeature(openingSeed, { create: createWhistSession,
      transition: transitionWhistSession, replay: () => createWhistSession(openingSeed) });
  });
  let recommendation = $derived(guidedLessonRecommendation(whistDef.learnSteps,
    whistGuidedRecommendation($feature.session.fullHand.completedTricks, whistLearningPosition($feature.session.fullHand).trump), onLesson));
</script>

<WhistHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
  guided {onBack} {recommendation} onSelect={feature.select}
  onPlay={() => feature.dispatch({ type: "play-card", cardId: $feature.selectedCardId })}
  onNextTrick={() => feature.dispatch({ type: "next-trick" })} onNextHand={onIndependentPlay} onReplay={feature.replay} />
