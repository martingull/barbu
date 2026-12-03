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
  import { ginChallengeProgress, ginNewChallenges, ginPersonalRecords } from "./ginProgression";
  import GinHandView from "./GinHandView.svelte";
  import GinExercise from "./GinExercise.svelte";
  import GinGuidedHand from "./GinGuidedHand.svelte";
  import GinMiniHand from "./GinMiniHand.svelte";
  import GinSettings from "./GinSettings.svelte";
  import { ginDefinitionFor, ginRunMiniHand } from "../../games/ginRummy";
  import { ginCoursesFor } from "../../lessons/gin-rummy/courses";
  import { ginReviewAdapter } from "../../lessons/gin-rummy/review";
  import { defaultGinSettings } from "../../domain/ginRummyRules";
  import { ginProfileNames, ginSettingsSummary } from "../../presentation/ginRummyDisplay";
  import { compareGinCardsForDisplay } from "../../presentation/rummyDisplay";
  import type { FeatureServices } from "../featureServices";
  import type { GinRummyFeature } from "./ginRummyFeature";
  let { feature, ...services }: FeatureServices & { feature: GinRummyFeature } = $props();
  const settingsChoice = untrack(() => feature.settings);
  const { haptics, opponentPreference, records } = untrack(() => feature);
  const { classic: classicRecords, american: americanRecords } = records;
  const classicCompletion = classicRecords.latestCompletion;
  const americanCompletion = americanRecords.latestCompletion;
  let matchRecords = $derived($settingsChoice.profile === "american" ? $americanRecords : $classicRecords);
  let challengeProgress = $derived(ginChallengeProgress(matchRecords));
  let completion = $derived($feature.session?.settings.profile === "american" ? $americanCompletion : $classicCompletion);
  let completedChallenges = $derived(completion && completion.matchId === $feature.session?.matchId
    ? ginNewChallenges(completion.before, $feature.session.settings.profile === "american" ? $americanRecords : $classicRecords).map(challenge => challenge.title) : []);
  let savedOpponent = $derived(opponentProfilePresentation($feature.saved?.opponentProfile));
  let definition = $derived(ginDefinitionFor($settingsChoice));
  let courses = $derived(ginCoursesFor($settingsChoice));
  let learningFixed = $state(false);
  const guided = untrack(() => createGuidedLearningNavigation(() => services.nextSeed(), tab => {
    learningFixed = false; feature.openTable(tab);
  }));
  $effect(() => { services.onSurfaceChange($guided.seed !== null || $feature.view === "hand" && $feature.session?.hand.phase !== "complete" || learningFixed); });
</script>

{#if $guided.seed !== null}
  <GuidedHandRun seed={$guided.seed} onNext={guided.start}>
    <GinGuidedHand seed={$guided.seed} settings={$settingsChoice} {haptics} onBack={guided.back} onIndependentPlay={guided.play} onLesson={guided.lesson} />
  </GuidedHandRun>
{:else if $feature.view === "hand" && $feature.session}
  <GinHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
    milestone={completion?.matchId === $feature.session.matchId ? completion?.milestone ?? undefined : undefined} {completedChallenges}
    onSelect={feature.select} onAction={feature.act} onBack={() => feature.openTable()} onNext={() => void feature.start(true)}
    onReplay={feature.replay} onNew={() => void feature.start()}
    onReviewLesson={$settingsChoice.profile === $feature.session.settings.profile ? guided.lesson : undefined} />
{:else}
  {#key $settingsChoice.profile}
  <GameLearning {...services} {definition} {courses} gameName="Gin Rummy" tab={$feature.tab}
    compareCards={compareGinCardsForDisplay}
    reviewAdapter={ginReviewAdapter}
    onGuidedPlay={guided.start} entry={$guided.entry} onEntryConsumed={guided.consumeEntry}
    onTab={feature.openTable} onSurfaceChange={fixed => { learningFixed = fixed; }}
    loadExercise={() => ({ seed: 0 })} exerciseTitle={() => "Gin Rummy"} drillTitle={step => step.trick.title}
    resultMessage={(clean, action) => action === ginRunMiniHand.action
      ? "Two cards aren't a run, but keeping them together can give the next draw more value."
      : clean ? "Take this skill into a full hand, or continue learning." : "Check the decisions you missed, then try this topic again."}>
    {#snippet settings()}
      <GinSettings settings={$settingsChoice} savedSettings={$feature.saved?.settings} hasSaved={Boolean($feature.saved)} onSelect={feature.selectSettings} />
    {/snippet}
    {#snippet customExercise(context)}
      {#if context.action === ginRunMiniHand.action}<GinMiniHand {context} settings={$settingsChoice} />
      {:else}<GinExercise {context} settings={$settingsChoice} />{/if}
    {/snippet}
    {#snippet play()}
      <PlayTabPanel table={definition.table} {...definition.playTabConfig} primaryWarning={$feature.error} primaryDisabled={$feature.dealing}
        onPrimary={() => void feature.start()} resumeLabel={$feature.saved ? "Continue Gin Rummy" : undefined}
        resumeNote={$feature.saved ? `${ginSettingsSummary($feature.saved.settings ?? defaultGinSettings)} · ${savedOpponent.title} (${savedOpponent.difficulty})` : undefined}
        onResume={$feature.saved ? feature.resume : undefined}>
        <OpponentProfilePicker selected={$opponentPreference} onChange={opponentPreference.set} records={matchRecords} />
        {#snippet afterActions()}
          <MatchChallengesPanel {...challengeProgress} />
          <MatchRecordsPanel opponent={`${opponentProfilePresentation($opponentPreference).title} · ${ginProfileNames[$settingsChoice.profile]}`}
            entries={ginPersonalRecords(matchRecords[$opponentPreference])} />
        {/snippet}
      </PlayTabPanel>
    {/snippet}
  </GameLearning>
  {/key}
{/if}
