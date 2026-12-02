<script lang="ts">
  import GuidedHandRun from "../../components/GuidedHandRun.svelte";
  import GameLearning from "../GameLearning.svelte";
  import PlayTabPanel from "../../components/PlayTabPanel.svelte";
  import CribbageHandView from "./CribbageHandView.svelte";
  import CribbageGuidedHand from "./CribbageGuidedHand.svelte";
  import CribbageExercise from "./CribbageExercise.svelte";
  import CribbagePointsSheet from "./CribbagePointsSheet.svelte";
  import { cribbageDef, cribbagePegMiniHand } from "../../games/cribbage";
  import CribbageMiniHand from "./CribbageMiniHand.svelte";
  import { cribbageReviewAdapter } from "../../lessons/cribbage/review";
  import { compareCribbageCardsForDisplay } from "../../presentation/cardOrdering";
  import type { CribbageFeature } from "./cribbageFeature";
  import { createGuidedLearningNavigation } from "../guidedHandFeature";
  import type { FeatureServices } from "../featureServices";
  let { feature, ...services }: FeatureServices & { feature: CribbageFeature } = $props();
  let learningFixed = $state(false);
  const guided = createGuidedLearningNavigation(() => services.nextSeed(), tab => { learningFixed = false; feature.openTable(tab); });
  let pointsOpen = $state(false);
  let savedDiscards = $derived(feature.discards);
  $effect(() => { services.onSurfaceChange($guided.seed !== null || $feature.view === "hand" || learningFixed); });
</script>

{#if $guided.seed !== null}
  <GuidedHandRun seed={$guided.seed} onNext={guided.start}>
    <CribbageGuidedHand seed={$guided.seed} onBack={guided.back} onIndependentPlay={guided.play} onLesson={guided.lesson} />
  </GuidedHandRun>
{:else if $feature.view === "hand" && $feature.session}
  <CribbageHandView session={$feature.session} selectedCardId={$feature.selectedCardId} discards={$savedDiscards} error={$feature.error}
    onSelect={feature.select} onAction={feature.act} onBack={() => feature.openTable()} onNew={() => void feature.start()} onReviewLesson={guided.lesson} />
{:else}
  <GameLearning {...services} definition={cribbageDef} gameName="Cribbage" tab={$feature.tab}
    reviewAdapter={cribbageReviewAdapter} compareCards={compareCribbageCardsForDisplay}
    entry={$guided.entry} onEntryConsumed={guided.consumeEntry}
    onGuidedPlay={guided.start} onTab={feature.openTable}
    onSurfaceChange={fixed => { learningFixed = fixed; }} loadExercise={() => ({ seed: 0 })} exerciseTitle={() => "Cribbage"} drillTitle={step => step.trick.title}
    resources={[
      { id: "reference", title: cribbageDef.table.learn.referenceTitle, summary: cribbageDef.table.learn.referenceSummary, onClick: services.onReference },
      { id: "points", title: "Points sheet", summary: "A short guide to combinations and their points.", onClick: () => { pointsOpen = true; } }
    ]}
    resultMessage={(clean, action) => action === cribbagePegMiniHand.action ? "Fifteen and thirty-one each score two. Only thirty-one resets the count immediately." : clean ? "Try the next skill or a guided deal." : "Review the combinations, then try another example."}>
    {#snippet customExercise(context)}
      {#if context.action === cribbagePegMiniHand.action}<CribbageMiniHand {context} />{:else}<CribbageExercise {context} onPoints={() => { pointsOpen = true; }} />{/if}
    {/snippet}
    {#snippet play()}<PlayTabPanel table={cribbageDef.table} {...cribbageDef.playTabConfig} primaryWarning={$feature.error} primaryDisabled={$feature.dealing}
      onPrimary={() => void feature.start()} resumeLabel={$feature.saved ? "Continue Cribbage" : undefined} onResume={$feature.saved ? feature.resume : undefined} />{/snippet}
  </GameLearning>
{/if}

{#if pointsOpen}<CribbagePointsSheet onClose={() => { pointsOpen = false; }} />{/if}
