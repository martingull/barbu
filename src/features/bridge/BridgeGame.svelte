<script lang="ts">
  import GuidedHandRun from "../../components/GuidedHandRun.svelte";
  import { untrack } from "svelte";
  import { createGuidedLearningNavigation } from "../guidedHandFeature";
  import GameLearning from "../GameLearning.svelte";
  import PlayTabPanel from "../../components/PlayTabPanel.svelte";
  import BridgeAuction from "./BridgeAuction.svelte";
  import BridgeHandView from "./BridgeHandView.svelte";
  import BridgeChoiceExercise from "./BridgeChoiceExercise.svelte";
  import BridgeGuidedHand from "./BridgeGuidedHand.svelte";
  import { bridgeDefinitionFor, bridgeEntryMiniHand } from "../../games/bridge";
  import BridgeMiniHand from "./BridgeMiniHand.svelte";
  import { bridgeEntryTakeaway } from "../../lessons/bridge/miniHand";
  import { bridgeSystemAgreement } from "../../domain/bridgeSystems";
  import { bridgeCoursesFor } from "../../lessons/bridge/courses";
  import { bridgeReviewAdapterFor } from "../../lessons/bridge/review";
  import BridgeSystemSettings from "./BridgeSystemSettings.svelte";
  import { bridgeLearningSteps, bridgeTakeaway } from "../../lessons/bridge/learning";
  import { compassSeatLabels } from "../../presentation/cardDisplay";
  import { savedBridgeRunSummary } from "./bridgePresentation";
  import type { FeatureServices } from "../featureServices";
  import type { BridgeFeature } from "./bridgeFeature";
  let { feature, ...services }: FeatureServices & { feature: BridgeFeature } = $props();
  const systemChoice = untrack(() => feature.biddingSystem);
  let definition = $derived(bridgeDefinitionFor($systemChoice));
  let courses = $derived(bridgeCoursesFor($systemChoice));
  let reviewAdapter = $derived(bridgeReviewAdapterFor($systemChoice));
  let learningFixed = $state(false);
  let guidedFixed = $state(false);
  const guided = untrack(() => createGuidedLearningNavigation(() => services.nextSeed(), tab => {
    guidedFixed = false; learningFixed = false; feature.openTable(tab);
  }));
  $effect(() => { services.onSurfaceChange($guided.seed !== null ? guidedFixed : $feature.view === "hand" ? $feature.session?.view === "fullHand" : learningFixed); });
  const names: Record<string, string> = { contracts: "contracts", dummy: "dummy", bidding: "bidding", responding: "respond to 1NT", support: "support partner's major", rebidding: "rebid in notrump", stayman: "Stayman", transfers: "Jacoby transfers", declarer: "declarer play", defense: "defense" };
</script>

{#if $guided.seed !== null}
  <GuidedHandRun seed={$guided.seed} onNext={guided.start}>
    <BridgeGuidedHand seed={$guided.seed} system={$systemChoice} onBack={guided.back} onLesson={guided.lesson}
      onIndependentPlay={guided.play} onSurfaceChange={fixed => { guidedFixed = fixed; }} />
  </GuidedHandRun>
{:else if $feature.view === "hand" && $feature.session}
  {#if $feature.session.view === "bridgeAuction"}
    <BridgeAuction session={$feature.session} error={$feature.error} dealing={$feature.dealing}
      onBack={() => feature.openTable()} onSelectCall={feature.selectCall} onConfirm={() => void feature.confirmAuction()} />
  {:else}
    <BridgeHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error} dealing={$feature.dealing}
      onBack={() => feature.openTable()} onSelect={feature.select} onPlay={() => feature.play()}
      onNextTrick={feature.nextTrick} onNextHand={() => void feature.start(true)} onReplay={feature.replay} />
  {/if}
{:else}
  {#key $systemChoice}
  <GameLearning {...services} {definition} {courses} {reviewAdapter} gameName="Bridge" tab={$feature.tab}
    onTab={feature.openTable} onSurfaceChange={fixed => { learningFixed = fixed; }}
    loadExercise={action => [bridgeEntryMiniHand.action, "bidding", "responding", "support", "contracts", "rebidding", "stayman", "transfers"].includes(action) ? { seed: 0 }
      : bridgeLearningSteps(action === "dummy" ? "dummy" : action === "defense" ? "defense" : "declarer")}
    exerciseTitle={action => action === bridgeEntryMiniHand.action ? bridgeEntryMiniHand.title : `Bridge practice: ${names[action]}`} drillTitle={() => "Bridge lesson"} drillEyebrow="Bridge" seatLabels={compassSeatLabels}
    onGuidedPlay={guided.start} entry={$guided.entry} onEntryConsumed={guided.consumeEntry}
    resultMessage={(_, action) => action === bridgeEntryMiniHand.action ? bridgeEntryTakeaway : bridgeTakeaway(action, $systemChoice)}>
    {#snippet settings()}
      <BridgeSystemSettings system={$systemChoice} savedSystem={$feature.saved?.biddingSystem} onSelect={feature.selectSystem} />
    {/snippet}
    {#snippet customExercise(context)}
      {#if context.action === bridgeEntryMiniHand.action}<BridgeMiniHand {context} />
      {:else}<BridgeChoiceExercise {context} system={$systemChoice} />{/if}
    {/snippet}
    {#snippet play()}
      <PlayTabPanel table={definition.table} {...definition.playTabConfig}
        footerNote={bridgeSystemAgreement($systemChoice)}
        primaryDisabled={$feature.dealing} primaryWarning={$feature.error} onPrimary={() => void feature.start()}
        resumeLabel={$feature.saved ? "Continue Bridge" : undefined} resumeNote={$feature.saved ? savedBridgeRunSummary($feature.saved) : undefined}
        onResume={$feature.saved ? feature.resume : undefined} />
    {/snippet}
  </GameLearning>
  {/key}
{/if}
