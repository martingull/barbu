<script lang="ts">
  import GuidedHandRun from "../../components/GuidedHandRun.svelte";
  import GameLearning from "../GameLearning.svelte";
  import PlayTabPanel from "../../components/PlayTabPanel.svelte";
  import EuchreHandView from "./EuchreHandView.svelte";
  import EuchreExercise from "./EuchreExercise.svelte";
  import EuchreGuidedHand from "./EuchreGuidedHand.svelte";
  import { euchreDef, euchreDrawMiniHand } from "../../games/euchre";
  import EuchreMiniHand from "./EuchreMiniHand.svelte";
  import { euchreDrawTakeaway } from "../../lessons/euchre/miniHand";
  import { euchreReviewAdapter } from "../../lessons/euchre/review";
  import type { FeatureServices } from "../featureServices";
  import type { EuchreFeature } from "./euchreFeature";
  import { createGuidedLearningNavigation } from "../guidedHandFeature";
  let { feature, ...services }: FeatureServices & { feature: EuchreFeature } = $props();
  let learningFixed = $state(false);
  const guided = createGuidedLearningNavigation(() => services.nextSeed(), tab => { learningFixed = false; feature.openTable(tab); });
  $effect(() => { services.onSurfaceChange($guided.seed !== null || $feature.view === "hand" || learningFixed); });
</script>

{#if $guided.seed !== null}
  <GuidedHandRun seed={$guided.seed} onNext={guided.start}>
    <EuchreGuidedHand seed={$guided.seed} onBack={guided.back} onIndependentPlay={guided.play} onLesson={guided.lesson} />
  </GuidedHandRun>
{:else if $feature.view === "hand" && $feature.session}
  <EuchreHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
    onSelect={feature.select} onAction={feature.act} onBack={() => feature.openTable()}
    onNext={() => void feature.start(true)} onReplay={feature.replay} onNew={() => void feature.start()} onReviewLesson={guided.lesson} />
{:else}
  <GameLearning {...services} definition={euchreDef} gameName="Euchre" tab={$feature.tab}
    reviewAdapter={euchreReviewAdapter}
    entry={$guided.entry} onEntryConsumed={guided.consumeEntry}
    onGuidedPlay={guided.start} onTab={feature.openTable}
    onSurfaceChange={fixed => { learningFixed = fixed; }} loadExercise={() => ({ seed: 0 })}
    exerciseTitle={() => "Euchre"} drillTitle={step => step.trick.title}
    resultMessage={(clean, action) => action === euchreDrawMiniHand.action ? euchreDrawTakeaway : clean ? "Take this skill into a guided hand, or continue learning." : "Review the choices, then try a different example."}>
    {#snippet customExercise(context)}
      {#if context.action === euchreDrawMiniHand.action}<EuchreMiniHand {context} />{:else}<EuchreExercise {context} />{/if}
    {/snippet}
    {#snippet play()}
      <PlayTabPanel table={euchreDef.table} {...euchreDef.playTabConfig} primaryWarning={$feature.error} primaryDisabled={$feature.dealing}
        onPrimary={() => void feature.start()} resumeLabel={$feature.saved ? "Continue Euchre" : undefined} onResume={$feature.saved ? feature.resume : undefined} />
    {/snippet}
  </GameLearning>
{/if}
