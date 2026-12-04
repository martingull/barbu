<script lang="ts">
  import BarbuContractIntro from "./BarbuContractIntro.svelte";
  import BarbuHandView from "./BarbuHandView.svelte";
  import DominoHandView from "./DominoHandView.svelte";
  import { runWeakestContract } from "./barbuPresentation";
  import type { FullHandContract } from "../../domain/types";
  import type { BarbuFeature } from "./barbuFeature";
  import { barbuHandSuggestion } from "./barbuGuidance";
  import { barbuDef } from "../../games/barbu";
  import { guidedLessonRecommendation } from "../guidedHandFeature";
  import { untrack } from "svelte";
  import { barbuNewChallenges } from "./barbuProgression";
  let { feature, onBack, onStandaloneHand, onReviewLesson }: {
    feature: BarbuFeature; onBack: () => void; onStandaloneHand: (contract: FullHandContract) => void;
    onReviewLesson: (action: string) => void;
  } = $props();
  const { records, trickPace } = untrack(() => feature);
  const latestCompletion = records.latestCompletion;
  let completion = $derived($latestCompletion?.matchId === $feature.session?.matchId ? $latestCompletion : null);
  let completedChallenges = $derived(completion ? barbuNewChallenges(completion.before, $records).map(challenge => challenge.title) : []);
  function replayWeakest() {
    const weakest = runWeakestContract($feature.session?.results ?? []);
    if (weakest) onStandaloneHand(weakest.contract);
  }
  let dominoSuggestion = barbuHandSuggestion("Domino", []);
  let dominoRecommendation = $derived(dominoSuggestion ? guidedLessonRecommendation(barbuDef.learnSteps, dominoSuggestion, onReviewLesson) : undefined);
</script>

{#if $feature.session}
  {@const session = $feature.session}
  {#if session.view === "runContractIntro"}
    <BarbuContractIntro {session} error={$feature.error} dealing={$feature.dealing} {onBack} onStart={feature.startHand} />
  {:else if session.view === "fullHand" && session.fullHand}
    <BarbuHandView {session} hand={session.fullHand} reviewCount={session.fullHandReviewTrickCount}
      automatic={$trickPace} milestone={completion?.milestone ?? undefined} {completedChallenges}
      selectedCardId={$feature.selectedCardId} error={$feature.error} dealing={$feature.dealing}
      {onBack} {onReviewLesson} onSelect={feature.select} onPlay={() => feature.play()} onNextTrick={feature.nextTrick}
      onNextHand={feature.nextContract} onReplay={feature.replay} onReplayWeakest={replayWeakest} onNewGame={() => void feature.start()} />
  {:else if session.dominoHand}
    <DominoHandView {session} dominoHand={session.dominoHand} dominoSelectedCardId={$feature.selectedCardId} recommendation={dominoRecommendation}
      milestone={completion?.milestone ?? undefined} {completedChallenges}
      dominoError={$feature.error} dominoLastMoveReason={$feature.lastMoveReason}
      {onBack} onSelect={feature.select} onFocus={feature.focus} onPlace={feature.place} onPass={feature.pass}
      onNextHand={feature.nextContract} onReplay={feature.replay} onReplayWeakest={replayWeakest} onNewGame={() => void feature.start()} />
  {/if}
{/if}
