<script lang="ts">
  import { untrack } from "svelte";
  import { createHeartsGuidedSession, transitionHeartsGuidedSession } from "../../domain/heartsGuidedSession";
  import HeartsPassing from "./HeartsPassing.svelte";
  import HeartsHandView from "./HeartsHandView.svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { heartsHandRecommendation, type HeartsGuidedSuggestion } from "./heartsGuidance";
  import { heartsCompletedDecisions } from "../../domain/heartsDecisionReview";
  import { heartsDef } from "../../games/hearts";

  let { seed, onBack, onIndependentPlay, onLesson }: {
    seed: number; onBack: (practice?: HeartsGuidedSuggestion) => void; onIndependentPlay: (practice?: HeartsGuidedSuggestion) => void; onLesson: (action: string) => void;
  } = $props();
  const feature = untrack(() => createGuidedHandFeature(seed, {
    create: createHeartsGuidedSession,
    transition: transitionHeartsGuidedSession,
    replay: state => transitionHeartsGuidedSession(state, { type: "replay" })
  }));
  let session = $derived($feature.session.session);
  let example = $derived($feature.session.example);
  let decisions = $derived(heartsCompletedDecisions(session));
  let suggestion = $derived(session.fullHand.status === "complete" ? heartsHandRecommendation(session.fullHand.completedTricks, decisions, example) : undefined);
  let practice = $derived(example ? suggestion : undefined);
  let recommendation = $derived(suggestion ? guidedLessonRecommendation(heartsDef.learnSteps, suggestion, onLesson) : undefined);
</script>

{#if session.phase === "passing"}
  <HeartsPassing {session} error={$feature.error} guided onBack={() => onBack()}
    onSelect={cardId => feature.dispatch({ type: "select-pass", cardId })} onPass={() => feature.dispatch({ type: "pass" })} />
{:else}
  <HeartsHandView {session} selectedCardId={$feature.selectedCardId} error={$feature.error} dealing={false} guided onBack={() => onBack(practice)}
    onSelect={feature.select} onPlay={() => feature.dispatch({ type: "play-card", cardId: $feature.selectedCardId })}
    onNextTrick={() => feature.dispatch({ type: "next-trick" })} onNextHand={() => onIndependentPlay(practice)}
    {recommendation} {decisions} preferredNumber={example?.trickNumber} prioritisePractice={!!practice}
    onReplay={feature.replay} />
{/if}
