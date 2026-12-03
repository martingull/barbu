<script lang="ts">
  import { untrack } from "svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { createSpadesSession, transitionSpadesSession } from "../../domain/spadesSession";
  import SpadesHandView from "./SpadesHandView.svelte";
  import { spadesDef } from "../../games/spades";
  import { spadesHandRecommendation } from "./spadesGuidance";
  import { spadesCompletedReview } from "../../domain/spadesDecisionReview";
  import { get } from "svelte/store";
  import { withSpadesHaptics } from "./spadesHaptics";
  import type { HapticFeedback } from "../hapticFeedback";
  let { seed, haptics, onBack, onIndependentPlay, onLesson }: {
    seed: number; haptics: HapticFeedback; onBack: () => void; onIndependentPlay: () => void; onLesson: (action: string) => void;
  } = $props();
  const feature = untrack(() => {
    const openingSeed = seed;
    return createGuidedHandFeature(openingSeed, { create: createSpadesSession,
      transition: transitionSpadesSession, replay: () => createSpadesSession(openingSeed) });
  });
  const feedback = (action: () => void) => withSpadesHaptics(haptics, () => get(feature), action);
  let handReview = $derived(spadesCompletedReview($feature.session));
  let recommendation = $derived(guidedLessonRecommendation(spadesDef.learnSteps,
    spadesHandRecommendation($feature.session.fullHand.completedTricks, $feature.session.bids, handReview), onLesson));
</script>

<SpadesHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
  dealing={false} guided {onBack} {recommendation} {handReview} onSelect={cardId => feedback(() => feature.select(cardId))}
  onPlay={() => feedback(() => feature.dispatch({ type: "play-card", cardId: $feature.selectedCardId }))}
  onNextTrick={() => feature.dispatch({ type: "next-trick" })} onNextHand={onIndependentPlay} onReplay={feature.replay}
  onBid={bid => feedback(() => feature.dispatch({ type: "set-bid", bid }))} onToggleBids={() => feature.dispatch({ type: "toggle-bids" })}
  onStartPlay={() => feedback(() => feature.dispatch({ type: "start-play" }))} />
