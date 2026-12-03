<script lang="ts">
  import GuidedHandRun from "../../components/GuidedHandRun.svelte";
  import { untrack } from "svelte";
  import { createGuidedLearningNavigation } from "../guidedHandFeature";
  import GameLearning from "../GameLearning.svelte";
  import PlayTabPanel from "../../components/PlayTabPanel.svelte";
  import OpponentProfilePicker from "../../components/OpponentProfilePicker.svelte";
  import MatchRecordsPanel from "../../components/MatchRecordsPanel.svelte";
  import MatchChallengesPanel from "../../components/MatchChallengesPanel.svelte";
  import { opponentProfilePresentation } from "../../presentation/opponentProfiles";
  import { spadesChallengeProgress, spadesNewChallenges, spadesPersonalRecords } from "./spadesProgression";
  import SpadesHandView from "./SpadesHandView.svelte";
  import SpadesGuidedHand from "./SpadesGuidedHand.svelte";
  import SpadesMiniHand from "./SpadesMiniHand.svelte";
  import SpadesChoiceExercise from "./SpadesChoiceExercise.svelte";
  import { spadesDef, spadesPartnerMiniHand } from "../../games/spades";
  import { isSpadesChoiceTopic } from "../../lessons/spades/choices";
  import { spadesMatchTarget } from "../../domain/spadesScoring";
  import { spadesLearningSteps, spadesTakeaway, type SpadesLearningTopic } from "../../lessons/spades/learning";
  import { spadesReviewAdapter } from "../../lessons/spades/review";
  import { spadesMiniHandTakeaway } from "../../lessons/spades/miniHand";
  import { savedSpadesRunSummary } from "./spadesPresentation";
  import type { FeatureServices } from "../featureServices";
  import type { SpadesFeature } from "./spadesFeature";
  let { feature, ...services }: FeatureServices & { feature: SpadesFeature } = $props();
  let learningFixed = $state(false);
  const { haptics, trickPace, opponentPreference, records } = untrack(() => feature);
  const latestCompletion = records.latestCompletion;
  let challengeProgress = $derived(spadesChallengeProgress($records));
  let completion = $derived($latestCompletion?.matchId === $feature.session?.matchId ? $latestCompletion : null);
  let completedChallenges = $derived(completion ? spadesNewChallenges(completion.before, $records).map(challenge => challenge.title) : []);
  const guided = untrack(() => createGuidedLearningNavigation(() => services.nextSeed(), tab => {
    learningFixed = false; feature.openTable(tab);
  }));
  $effect(() => { services.onSurfaceChange($guided.seed !== null || $feature.view === "hand" && $feature.session?.fullHand.status !== "complete" || learningFixed); });
  const names = new Map(spadesDef.learnSteps.map(step => [step.action as string, step.title]));
</script>

{#if $guided.seed !== null}
  <GuidedHandRun seed={$guided.seed} onNext={guided.start}>
    <SpadesGuidedHand seed={$guided.seed} {haptics} onBack={guided.back} onIndependentPlay={guided.play} onLesson={guided.lesson} />
  </GuidedHandRun>
{:else if $feature.view === "hand" && $feature.session}
  <SpadesHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
    automatic={$trickPace} milestone={completion?.milestone ?? undefined} {completedChallenges}
    dealing={$feature.dealing} onBack={() => feature.openTable()} onSelect={feature.select} onPlay={() => feature.play()}
    onNextTrick={feature.nextTrick} onNextHand={() => void feature.start(true)} onReplay={feature.replay}
    onBid={feature.setBid} onToggleBids={feature.toggleBids} onStartPlay={feature.startPlay} onReviewLesson={guided.lesson} />
{:else}
  <GameLearning {...services} definition={spadesDef} gameName="Spades" tab={$feature.tab}
    reviewAdapter={spadesReviewAdapter}
    onGuidedPlay={guided.start} entry={$guided.entry} onEntryConsumed={guided.consumeEntry}
    onTab={feature.openTable} onSurfaceChange={fixed => { learningFixed = fixed; }}
    loadExercise={action => isSpadesChoiceTopic(action) || action === spadesPartnerMiniHand.action ? { seed: 0 } : spadesLearningSteps(action as SpadesLearningTopic)}
    exerciseTitle={action => `Spades practice: ${names.get(action)?.toLowerCase() ?? "Spades"}`} drillTitle={() => "Spades lesson"} drillEyebrow="Spades"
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
        onResume={$feature.saved ? feature.resume : undefined}>
        <OpponentProfilePicker selected={$opponentPreference} onChange={opponentPreference.set} records={$records} />
        <small class="saved-run-note">Barbu is your partner. Both opponents play at the selected difficulty.</small>
        {#snippet afterActions()}
          <MatchChallengesPanel {...challengeProgress} />
          <MatchRecordsPanel opponent={opponentProfilePresentation($opponentPreference).title} entries={spadesPersonalRecords($records[$opponentPreference])} />
        {/snippet}
      </PlayTabPanel>
    {/snippet}
  </GameLearning>
{/if}
