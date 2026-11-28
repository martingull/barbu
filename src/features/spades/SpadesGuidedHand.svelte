<script lang="ts">
  import { untrack } from "svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { createSpadesSession, transitionSpadesSession } from "../../domain/spadesSession";
  import SpadesHandView from "./SpadesHandView.svelte";
  import { spadesDef } from "../../games/spades";
  import { spadesGuidedRecommendation } from "./spadesGuidance";
  let { seed, onBack, onIndependentPlay, onLesson }: {
    seed: number; onBack: () => void; onIndependentPlay: () => void; onLesson: (action: string) => void;
  } = $props();
  const feature = untrack(() => {
    const openingSeed = seed;
    return createGuidedHandFeature(openingSeed, { create: createSpadesSession,
      transition: transitionSpadesSession, replay: () => createSpadesSession(openingSeed) });
  });
  let recommendation = $derived(guidedLessonRecommendation(spadesDef.learnSteps,
    spadesGuidedRecommendation($feature.session.fullHand.completedTricks, $feature.session.bids), onLesson));
</script>

<SpadesHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
  dealing={false} guided {onBack} {recommendation} onSelect={feature.select}
  onPlay={() => feature.dispatch({ type: "play-card", cardId: $feature.selectedCardId })}
  onNextTrick={() => feature.dispatch({ type: "next-trick" })} onNextHand={onIndependentPlay} onReplay={feature.replay}
  onBid={bid => feature.dispatch({ type: "set-bid", bid })} onToggleBids={() => feature.dispatch({ type: "toggle-bids" })}
  onStartPlay={() => feature.dispatch({ type: "start-play" })} />
