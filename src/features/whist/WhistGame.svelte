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
  import { whistChallengeProgress, whistNewChallenges, whistPersonalRecords } from "./whistProgression";
  import WhistHandView from "./WhistHandView.svelte";
  import WhistGuidedHand from "./WhistGuidedHand.svelte";
  import WhistMiniHand from "./WhistMiniHand.svelte";
  import { whistDef, whistReturnMiniHand, type WhistLearnPathAction } from "../../games/whist";
  import { whistGuidedFollowUpAction, whistGuidedFollowUpStep, whistLearningSteps, whistTakeaway } from "../../lessons/whist/learning";
  import { whistReviewAdapter } from "../../lessons/whist/review";
  import { whistMiniHandTakeaway } from "../../lessons/whist/miniHand";
  import { savedWhistRunSummary } from "../../persistence/whistSave";
  import type { FeatureServices } from "../featureServices";
  import type { WhistFeature } from "./whistFeature";

  let { feature, ...services }: FeatureServices & { feature: WhistFeature } = $props();
  let learningFixed = $state(false);
  const { haptics, trickPace, opponentPreference, records } = untrack(() => feature);
  const { game: gameRecords, rubber: rubberRecords } = records;
  const gameCompletion = gameRecords.latestCompletion;
  const rubberCompletion = rubberRecords.latestCompletion;
  let matchRecords = $derived($feature.mode === "rubber" ? $rubberRecords : $gameRecords);
  let challengeProgress = $derived(whistChallengeProgress($feature.mode, matchRecords));
  let completion = $derived($feature.session?.mode === "rubber" ? $rubberCompletion : $gameCompletion);
  let completedChallenges = $derived(completion && completion.matchId === $feature.session?.matchId
    ? whistNewChallenges($feature.session.mode, completion.before, $feature.session.mode === "rubber" ? $rubberRecords : $gameRecords).map(challenge => challenge.title) : []);
  let savedOpponent = $derived(opponentProfilePresentation($feature.saved?.fullHand.opponentProfile));
  const guided = untrack(() => createGuidedLearningNavigation(() => services.nextSeed(), tab => {
    learningFixed = false; feature.openTable(tab);
  }));
  $effect(() => { services.onSurfaceChange($guided.seed !== null || $feature.view === "hand" && $feature.session?.fullHand.status !== "complete" || learningFixed); });
  const names = Object.fromEntries(whistDef.learnSteps.map(step => [step.action, step.title.toLowerCase()]));
</script>

{#if $guided.seed !== null}
  <GuidedHandRun seed={$guided.seed} onNext={guided.start}>
    <WhistGuidedHand seed={$guided.seed} {haptics} onBack={guided.back} onIndependentPlay={guided.play} onLesson={guided.lesson} />
  </GuidedHandRun>
{:else if $feature.view === "hand" && $feature.session}
  <WhistHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
    automatic={$trickPace} milestone={completion?.matchId === $feature.session.matchId ? completion?.milestone ?? undefined : undefined} {completedChallenges}
    dealing={$feature.dealing} onBack={() => feature.openTable()} onSelect={feature.select} onPlay={() => feature.play()}
    onNextTrick={feature.nextTrick} onNextHand={() => void feature.start(true)} onReplay={feature.replay} onReviewLesson={guided.lesson} />
{:else}
  <GameLearning {...services} definition={whistDef} gameName="Whist" tab={$feature.tab}
    reviewAdapter={whistReviewAdapter}
    onTab={feature.openTable} onSurfaceChange={fixed => { learningFixed = fixed; }}
    onGuidedPlay={guided.start} entry={$guided.entry} onEntryConsumed={guided.consumeEntry}
    loadExercise={action => action === whistReturnMiniHand.action ? { seed: 0 }
      : action === whistGuidedFollowUpAction ? [whistGuidedFollowUpStep()] : whistLearningSteps(action as WhistLearnPathAction)}
    exerciseTitle={action => action === whistGuidedFollowUpAction ? "From your guided hand" : `Whist practice: ${names[action as WhistLearnPathAction]}`}
    drillTitle={step => step.scenarioId === whistGuidedFollowUpAction ? step.title : "Whist lesson"} drillEyebrow="Whist"
    resultMessage={(_clean, action) => action === whistReturnMiniHand.action ? whistMiniHandTakeaway
      : action === whistGuidedFollowUpAction ? "When you play last, check whether a legal card can win the trick for your partnership." : whistTakeaway(action)}>
    {#snippet customExercise(context)}<WhistMiniHand {context} />{/snippet}
    {#snippet play()}
      <PlayTabPanel table={whistDef.table} {...whistDef.playTabConfig}
        primaryDisabled={$feature.dealing} primaryWarning={$feature.error} onPrimary={() => void feature.start()}
        resumeLabel={$feature.saved ? "Continue Whist" : undefined} resumeNote={$feature.saved ? `${savedWhistRunSummary($feature.saved)} · ${savedOpponent.title} (${savedOpponent.difficulty})` : undefined}
        onResume={$feature.saved ? feature.resume : undefined}>
        <fieldset class="whist-session-options" role="radiogroup" aria-label="Whist session">
          <legend>Session</legend>
          <label><input type="radio" name="whist-session" value="game" checked={$feature.mode === "game"} onchange={() => feature.setMode("game")} /><span>Single game<small>First to 5 points</small></span></label>
          <label><input type="radio" name="whist-session" value="rubber" checked={$feature.mode === "rubber"} onchange={() => feature.setMode("rubber")} /><span>Rubber<small>Best of three games</small></span></label>
        </fieldset>
        <OpponentProfilePicker selected={$opponentPreference} onChange={opponentPreference.set} records={matchRecords} />
        <small class="saved-run-note">Barbu is your partner. Both opponents play at the selected difficulty.</small>
        {#snippet afterActions()}
          <MatchChallengesPanel {...challengeProgress} />
          <MatchRecordsPanel opponent={`${opponentProfilePresentation($opponentPreference).title} · ${$feature.mode === "rubber" ? "Rubber" : "Single game"}`}
            entries={whistPersonalRecords(matchRecords[$opponentPreference], $feature.mode)} />
        {/snippet}
      </PlayTabPanel>
    {/snippet}
  </GameLearning>
{/if}
