<script lang="ts">
  import GuidedHandRun from "../../components/GuidedHandRun.svelte";
  import GameLearning from "../GameLearning.svelte";
  import PlayTabPanel from "../../components/PlayTabPanel.svelte";
  import BeloteHandView from "./BeloteHandView.svelte";
  import BeloteExercise from "./BeloteExercise.svelte";
  import BeloteGuidedHand from "./BeloteGuidedHand.svelte";
  import { beloteDef, beloteTensMiniHand } from "../../games/belote";
  import BeloteMiniHand from "./BeloteMiniHand.svelte";
  import { beloteTensTakeaway } from "../../lessons/belote/miniHand";
  import { beloteReviewAdapter } from "../../lessons/belote/review";
  import type { FeatureServices } from "../featureServices";
  import type { BeloteFeature } from "./beloteFeature";
  import { createGuidedLearningNavigation } from "../guidedHandFeature";
  let { feature, ...services }: FeatureServices & { feature: BeloteFeature } = $props();
  let learningFixed = $state(false);
  const guided = createGuidedLearningNavigation(() => services.nextSeed(), tab => { learningFixed = false; feature.openTable(tab); });
  $effect(() => { services.onSurfaceChange($guided.seed !== null || $feature.view === "hand" || learningFixed); });
</script>
{#if $guided.seed !== null}
  <GuidedHandRun seed={$guided.seed} onNext={guided.start}>
    <BeloteGuidedHand seed={$guided.seed} onBack={guided.back} onIndependentPlay={guided.play} onLesson={guided.lesson} />
  </GuidedHandRun>
{:else if $feature.view === "hand" && $feature.session}
  <BeloteHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error} onSelect={feature.select} onAction={feature.act}
    onBack={() => feature.openTable()} onNext={() => void feature.start(true)} onReplay={feature.replay} onNew={() => void feature.start()} onReviewLesson={guided.lesson} />
{:else}
  <GameLearning {...services} definition={beloteDef} gameName="Belote" tab={$feature.tab} onGuidedPlay={guided.start} reviewAdapter={beloteReviewAdapter}
    entry={$guided.entry} onEntryConsumed={guided.consumeEntry}
    onTab={feature.openTable} onSurfaceChange={fixed => { learningFixed = fixed; }} loadExercise={() => ({ seed: 0 })}
    exerciseTitle={() => "Belote"} drillTitle={step => step.trick.title}
    resultMessage={(clean, action) => action === beloteTensMiniHand.action ? beloteTensTakeaway : clean ? "Bring this skill to a guided deal or continue learning." : "Review the decisions, then try another example."}>
    {#snippet customExercise(context)}
      {#if context.action === beloteTensMiniHand.action}<BeloteMiniHand {context} />{:else}<BeloteExercise {context} />{/if}
    {/snippet}
    {#snippet play()}<PlayTabPanel table={beloteDef.table} {...beloteDef.playTabConfig} primaryWarning={$feature.error} primaryDisabled={$feature.dealing}
      onPrimary={() => void feature.start()} resumeLabel={$feature.saved ? "Continue Belote" : undefined} onResume={$feature.saved ? feature.resume : undefined} />{/snippet}
  </GameLearning>
{/if}
