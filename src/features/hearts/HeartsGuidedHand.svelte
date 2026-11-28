<script lang="ts">
  import { untrack } from "svelte";
  import { createHeartsSession, transitionHeartsSession, type HeartsSessionEvent } from "../../domain/heartsSession";
  import HeartsPassing from "./HeartsPassing.svelte";
  import HeartsHandView from "./HeartsHandView.svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { heartsGuidedRecommendation } from "./heartsGuidance";
  import { heartsDef } from "../../games/hearts";

  let { seed, onBack, onIndependentPlay, onLesson }: {
    seed: number; onBack: () => void; onIndependentPlay: () => void; onLesson: (action: string) => void;
  } = $props();
  const feature = untrack(() => createGuidedHandFeature(seed, {
    create: createHeartsSession,
    transition: (session, event: HeartsSessionEvent) => transitionHeartsSession(session, event),
    replay: session => transitionHeartsSession(session, { type: "replay" })
  }));
  let suggestion = $derived(heartsGuidedRecommendation($feature.session.fullHand.completedTricks));
  let recommendation = $derived(guidedLessonRecommendation(heartsDef.learnSteps, suggestion, onLesson));
</script>

{#if $feature.session.phase === "passing"}
  <HeartsPassing session={$feature.session} error={$feature.error} guided {onBack}
    onSelect={cardId => feature.dispatch({ type: "select-pass", cardId })} onPass={() => feature.dispatch({ type: "pass" })} />
{:else}
  <HeartsHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error} dealing={false} guided {onBack}
    onSelect={feature.select} onPlay={() => feature.dispatch({ type: "play-card", cardId: $feature.selectedCardId })}
    onNextTrick={() => feature.dispatch({ type: "next-trick" })} onNextHand={onIndependentPlay}
    {recommendation}
    onReplay={feature.replay} />
{/if}
