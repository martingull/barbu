<script lang="ts">
  import GuidedHandRun from "../../components/GuidedHandRun.svelte";
  import { untrack } from "svelte";
  import { createGuidedLearningNavigation } from "../guidedHandFeature";
  import GameLearning from "../GameLearning.svelte";
  import PlayTabPanel from "../../components/PlayTabPanel.svelte";
  import SpadesHandView from "./SpadesHandView.svelte";
  import SpadesGuidedHand from "./SpadesGuidedHand.svelte";
  import SpadesMiniHand from "./SpadesMiniHand.svelte";
  import SpadesChoiceExercise from "./SpadesChoiceExercise.svelte";
  import { spadesDef, spadesPartnerMiniHand, type SpadesLearnPathAction } from "../../games/spades";
  import { spadesMatchTarget } from "../../domain/spadesScoring";
  import { spadesLearningSteps, spadesTakeaway, type SpadesLearningTopic } from "../../lessons/spades/learning";
  import { spadesReviewAdapter } from "../../lessons/spades/review";
  import { spadesMiniHandTakeaway } from "../../lessons/spades/miniHand";
  import { savedSpadesRunSummary } from "./spadesPresentation";
  import type { FeatureServices } from "../featureServices";
  import type { SpadesFeature } from "./spadesFeature";
  let { feature, ...services }: FeatureServices & { feature: SpadesFeature } = $props();
  let learningFixed = $state(false);
  const guided = untrack(() => createGuidedLearningNavigation(() => services.nextSeed(), tab => {
    learningFixed = false; feature.openTable(tab);
  }));
  $effect(() => { services.onSurfaceChange($guided.seed !== null || $feature.view === "hand" || learningFixed); });
  const names: Record<SpadesLearnPathAction, string> = { object: "win your books", follow: "follow suit", trump: "trump or discard", bid: "bid books", bags: "avoid bags", score: "score a hand", lead: "lead spades legally", nil: "play nil", settle: "nil and set bids", "save-trump": "save your trump" };
</script>

{#if $guided.seed !== null}
  <GuidedHandRun seed={$guided.seed} onNext={guided.start}>
    <SpadesGuidedHand seed={$guided.seed} onBack={guided.back} onIndependentPlay={guided.play} onLesson={guided.lesson} />
  </GuidedHandRun>
{:else if $feature.view === "hand" && $feature.session}
  <SpadesHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
    dealing={$feature.dealing} onBack={() => feature.openTable()} onSelect={feature.select} onPlay={() => feature.play()}
    onNextTrick={feature.nextTrick} onNextHand={() => void feature.start(true)} onReplay={feature.replay}
    onBid={feature.setBid} onToggleBids={feature.toggleBids} onStartPlay={feature.startPlay} />
{:else}
  <GameLearning {...services} definition={spadesDef} gameName="Spades" tab={$feature.tab}
    reviewAdapter={spadesReviewAdapter}
    onGuidedPlay={guided.start} entry={$guided.entry} onEntryConsumed={guided.consumeEntry}
    onTab={feature.openTable} onSurfaceChange={fixed => { learningFixed = fixed; }}
    loadExercise={action => ["object", "bid", "score", "settle", spadesPartnerMiniHand.action].includes(action) ? { seed: 0 } : spadesLearningSteps(action as SpadesLearningTopic)}
    exerciseTitle={action => `Spades practice: ${names[action as SpadesLearnPathAction]}`} drillTitle={() => "Spades lesson"} drillEyebrow="Spades"
    resultMessage={(_clean, action) => action === spadesPartnerMiniHand.action ? spadesMiniHandTakeaway : spadesTakeaway(action)}>
    {#snippet customExercise(context)}
      {#if context.action === spadesPartnerMiniHand.action}<SpadesMiniHand {context} />
      {:else}<SpadesChoiceExercise {context} />{/if}
    {/snippet}
    {#snippet play()}
      <PlayTabPanel table={spadesDef.table} {...spadesDef.playTabConfig}
        footerNote={`Individual bids, nil, bags, and ten-bag penalties score locally. Play to ${spadesMatchTarget}.`}
        primaryDisabled={$feature.dealing} primaryWarning={$feature.error} onPrimary={() => void feature.start()}
        resumeLabel={$feature.saved ? "Continue Spades" : undefined} resumeNote={$feature.saved ? savedSpadesRunSummary($feature.saved) : undefined}
        onResume={$feature.saved ? feature.resume : undefined} />
    {/snippet}
  </GameLearning>
{/if}
