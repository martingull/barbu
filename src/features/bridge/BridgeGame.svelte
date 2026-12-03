<script lang="ts">
  import GuidedHandRun from "../../components/GuidedHandRun.svelte";
  import { untrack } from "svelte";
  import { createGuidedLearningNavigation } from "../guidedHandFeature";
  import GameLearning from "../GameLearning.svelte";
  import PlayTabPanel from "../../components/PlayTabPanel.svelte";
  import OpponentProfilePicker from "../../components/OpponentProfilePicker.svelte";
  import MatchChallengesPanel from "../../components/MatchChallengesPanel.svelte";
  import MatchRecordsPanel from "../../components/MatchRecordsPanel.svelte";
  import { opponentProfilePresentation } from "../../presentation/opponentProfiles";
  import { bridgeChallengeProgress, bridgeNewChallenges, bridgePersonalRecords } from "./bridgeProgression";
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
  import { bridgeLearningSteps, bridgeTakeaway, isBridgeCardTopic } from "../../lessons/bridge/learning";
  import { compassSeatLabels } from "../../presentation/cardDisplay";
  import { savedBridgeRunSummary } from "./bridgePresentation";
  import type { FeatureServices } from "../featureServices";
  import type { BridgeFeature } from "./bridgeFeature";
  let { feature, ...services }: FeatureServices & { feature: BridgeFeature } = $props();
  const systemChoice = untrack(() => feature.biddingSystem);
  const { haptics, trickPace, opponentPreference, records } = untrack(() => feature);
  let activeRecords = $derived(records[$systemChoice]);
  let boardRecords = $derived(records[$feature.session?.biddingSystem ?? $systemChoice]);
  let latestCompletion = $derived(boardRecords.latestCompletion);
  let completion = $derived($latestCompletion?.matchId === $feature.session?.matchId ? $latestCompletion : null);
  let completedChallenges = $derived(completion ? bridgeNewChallenges(completion.before, $boardRecords).map(challenge => challenge.title) : []);
  let definition = $derived(bridgeDefinitionFor($systemChoice));
  let courses = $derived(bridgeCoursesFor($systemChoice));
  let reviewAdapter = $derived(bridgeReviewAdapterFor($systemChoice));
  let learningFixed = $state(false);
  let guidedFixed = $state(false);
  const guided = untrack(() => createGuidedLearningNavigation(() => services.nextSeed(), tab => {
    guidedFixed = false; learningFixed = false; feature.openTable(tab);
  }));
  $effect(() => { services.onSurfaceChange($guided.seed !== null ? guidedFixed : $feature.view === "hand" ? $feature.session?.view === "fullHand" && $feature.session.fullHand.status !== "complete" : learningFixed); });
</script>

{#if $guided.seed !== null}
  <GuidedHandRun seed={$guided.seed} onNext={guided.start}>
    <BridgeGuidedHand seed={$guided.seed} system={$systemChoice} {haptics} onBack={guided.back} onLesson={guided.lesson}
      onIndependentPlay={guided.play} onSurfaceChange={fixed => { guidedFixed = fixed; }} />
  </GuidedHandRun>
{:else if $feature.view === "hand" && $feature.session}
  {#if $feature.session.view === "bridgeAuction"}
    <BridgeAuction session={$feature.session} error={$feature.error} dealing={$feature.dealing}
      onBack={() => feature.openTable()} onSelectCall={feature.selectCall} onConfirm={() => void feature.confirmAuction()}
      onReviewLesson={$systemChoice === $feature.session.biddingSystem ? guided.lesson : undefined} />
  {:else}
    <BridgeHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error} dealing={$feature.dealing}
      automatic={$trickPace} milestone={completion?.milestone ?? undefined} {completedChallenges}
      onBack={() => feature.openTable()} onSelect={feature.select} onPlay={() => feature.play()}
      onNextTrick={feature.nextTrick} onNextHand={() => void feature.start(true)} onReplay={feature.replay}
      onReviewLesson={$systemChoice === $feature.session.biddingSystem ? guided.lesson : undefined} />
  {/if}
{:else}
  {#key $systemChoice}
  <GameLearning {...services} {definition} {courses} {reviewAdapter} gameName="Bridge" tab={$feature.tab}
    onTab={feature.openTable} onSurfaceChange={fixed => { learningFixed = fixed; }}
    loadExercise={action => isBridgeCardTopic(action) ? bridgeLearningSteps(action) : { seed: 0 }}
    exerciseTitle={action => `Bridge practice: ${definition.learnSteps.find(step => step.action === action)?.title ?? action}`} drillTitle={() => "Bridge lesson"} drillEyebrow="Bridge" seatLabels={compassSeatLabels}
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
        onResume={$feature.saved ? feature.resume : undefined}>
        <OpponentProfilePicker unit="board" selected={$opponentPreference} onChange={opponentPreference.set} records={$activeRecords} />
        <small class="saved-run-note">Difficulty applies to East and West's card play. All seats use the selected bidding system. Continuing a table keeps its original choices.</small>
        {#snippet afterActions()}
          <MatchChallengesPanel unit="board" {...bridgeChallengeProgress($activeRecords)} />
          <MatchRecordsPanel unit="board" opponent={opponentProfilePresentation($opponentPreference).title} entries={bridgePersonalRecords($activeRecords[$opponentPreference])} />
        {/snippet}
      </PlayTabPanel>
    {/snippet}
  </GameLearning>
  {/key}
{/if}
