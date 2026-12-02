<script lang="ts">
  import GuidedHandRun from "../../components/GuidedHandRun.svelte";
  import GameLearning from "../GameLearning.svelte";
  import PlayTabPanel from "../../components/PlayTabPanel.svelte";
  import CanastaHandView from "./CanastaHandView.svelte";
  import CanastaExercise from "./CanastaExercise.svelte";
  import CanastaGuidedHand from "./CanastaGuidedHand.svelte";
  import { canastaDef, canastaPileMiniHand } from "../../games/canasta";
  import CanastaMiniHand from "./CanastaMiniHand.svelte";
  import { canastaReviewAdapter } from "../../lessons/canasta/review";
  import type { FeatureServices } from "../featureServices";
  import type { CanastaFeature } from "./canastaFeature";
  import { compareCanastaCardsForDisplay } from "../../presentation/cardOrdering";
  import { createGuidedLearningNavigation } from "../guidedHandFeature";
  let { feature, ...services }: FeatureServices & { feature: CanastaFeature } = $props();
  let learningFixed = $state(false);
  const guided = createGuidedLearningNavigation(() => services.nextSeed(), tab => { learningFixed = false; feature.openTable(tab); });
  $effect(() => { services.onSurfaceChange($guided.seed !== null || $feature.view === "hand" && $feature.session?.hand.phase !== "complete" || learningFixed); });
</script>
{#if $guided.seed !== null}
  <GuidedHandRun seed={$guided.seed} onNext={guided.start}>
    <CanastaGuidedHand seed={$guided.seed} onBack={guided.back} onIndependentPlay={guided.play} onLesson={guided.lesson} />
  </GuidedHandRun>
{:else if $feature.view === "hand" && $feature.session}
  <CanastaHandView session={$feature.session} error={$feature.error} onAction={feature.act} onBack={() => feature.openTable()}
    onNext={() => void feature.start(true)} onReplay={feature.replay} onNew={() => void feature.start()} onReviewLesson={guided.lesson} />
{:else}
  <GameLearning {...services} definition={canastaDef} gameName="Canasta" tab={$feature.tab}
    reviewAdapter={canastaReviewAdapter}
    entry={$guided.entry} onEntryConsumed={guided.consumeEntry}
    compareCards={compareCanastaCardsForDisplay}
    onGuidedPlay={guided.start}
    onTab={feature.openTable} onSurfaceChange={fixed => { learningFixed = fixed; }}
    loadExercise={() => ({ seed: 0 })} exerciseTitle={() => "Canasta"} drillTitle={step => step.trick.title}
    resultMessage={(clean, action) => action === canastaPileMiniHand.action ? "Match the top discard with a natural pair. Meet your opening from hand before collecting the pile." : clean ? "Take this skill into a guided hand, or continue learning." : "Review the decisions you missed, then try this topic again."}>
    {#snippet customExercise(context)}
      {#if context.action === canastaPileMiniHand.action}<CanastaMiniHand {context} />{:else}<CanastaExercise {context} />{/if}
    {/snippet}
    {#snippet play()}
      <PlayTabPanel table={canastaDef.table} {...canastaDef.playTabConfig} primaryWarning={$feature.error} primaryDisabled={$feature.dealing}
        onPrimary={() => void feature.start()} resumeLabel={$feature.saved ? "Continue Canasta" : undefined} onResume={$feature.saved ? feature.resume : undefined} />
    {/snippet}
  </GameLearning>
{/if}
