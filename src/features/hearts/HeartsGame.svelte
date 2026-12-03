<script lang="ts">
  import GuidedHandRun from "../../components/GuidedHandRun.svelte";
  import { untrack } from "svelte";
  import { createGuidedLearningNavigation, guidedLessonRecommendation } from "../guidedHandFeature";
  import type { HeartsGuidedSuggestion } from "./heartsGuidance";
  import GameLearning from "../GameLearning.svelte";
  import PlayTabPanel from "../../components/PlayTabPanel.svelte";
  import OpponentProfilePicker from "../../components/OpponentProfilePicker.svelte";
  import MatchRecordsPanel from "../../components/MatchRecordsPanel.svelte";
  import MatchChallengesPanel from "../../components/MatchChallengesPanel.svelte";
  import { heartsChallengeProgress, heartsNewChallenges } from "./heartsChallenges";
  import { heartsPersonalRecords } from "./heartsPresentation";
  import { opponentProfilePresentation } from "../../presentation/opponentProfiles";
  import HeartsPassing from "./HeartsPassing.svelte";
  import HeartsHandView from "./HeartsHandView.svelte";
  import HeartsPassExercise from "./HeartsPassExercise.svelte";
  import HeartsGuidedHand from "./HeartsGuidedHand.svelte";
  import HeartsMiniHand from "./HeartsMiniHand.svelte";
  import { heartsDef, heartsIntroduction, heartsMiniHands, type HeartsPracticeAction } from "../../games/hearts";
  import { heartsIntroductionSteps } from "../../lessons/hearts/introduction";
  import { heartsLessonTakeaway } from "../../lessons/hearts/takeaways";
  import { isHeartsGuidedFollowUp, type HeartsPracticeFocus } from "../../domain/heartsPractice";
  import { heartsGuidedFollowUpStep, heartsPracticeSteps } from "../../lessons/hearts/exercises";
  import { heartsReviewAdapter } from "../../lessons/hearts/review";
  import { heartsStrategySteps, isHeartsStrategyAction } from "../../lessons/hearts/strategy";
  import { savedHeartsRunSummary } from "../../persistence/heartsSave";
  import type { FeatureServices, LearningEntry } from "../featureServices";
  import type { HeartsFeature } from "./heartsFeature";

  let { feature, initialEntry, onEntryConsumed, onExploreBarbu, ...services }: FeatureServices & {
    feature: HeartsFeature; initialEntry?: LearningEntry; onEntryConsumed?: () => void; onExploreBarbu?: () => void;
  } = $props();
  let learningFixed = $state(false);
  const trickPace = untrack(() => feature.trickPace);
  const haptics = untrack(() => feature.haptics);
  const opponentPreference = untrack(() => feature.opponentPreference);
  const matchRecords = untrack(() => feature.records);
  const latestMilestone = untrack(() => feature.records.latestMilestone);
  const latestCompletion = untrack(() => feature.records.latestCompletion);
  let challengeProgress = $derived(heartsChallengeProgress($matchRecords));
  let completedChallenges = $derived($latestCompletion && $latestCompletion.matchId === $feature.session?.matchId
    ? heartsNewChallenges($latestCompletion.before, $matchRecords).map(challenge => challenge.title) : []);
  let savedOpponent = $derived(opponentProfilePresentation(($feature.saved?.fullHand ?? $feature.saved?.heartsPassingHand)?.heartsOpponentProfile));
  const guided = untrack(() => createGuidedLearningNavigation(() => services.nextSeed(), tab => {
    learningFixed = false; feature.openTable(tab);
  }));
  let practice = $state<HeartsGuidedSuggestion>();
  let guidedPractice = $derived(practice ? guidedLessonRecommendation(heartsDef.learnSteps, practice, openGuidedLesson) : undefined);
  function leaveGuided(destination: "learn" | "play", suggestion?: HeartsGuidedSuggestion) {
    if (suggestion) practice = suggestion;
    if (destination === "learn") guided.back();
    else guided.play();
  }
  function openGuidedLesson(action: string) {
    if ((practice?.followUp ?? practice?.action) === action) practice = undefined;
    guided.lesson(action);
  }
  $effect(() => { services.onSurfaceChange($guided.seed !== null || $feature.view === "hand" && $feature.session?.fullHand.status !== "complete" || learningFixed); });
  function consumeEntry() {
    if ($guided.entry) guided.consumeEntry();
    else onEntryConsumed?.();
  }
  const focuses: Record<Exclude<HeartsPracticeAction, "pass">, HeartsPracticeFocus> = {
    first: "first-trick", avoid: "avoid-hearts", queen: "queen-danger", break: "break-hearts", moon: "stop-moon", score: "score-hand"
  };
  const names: Record<HeartsPracticeAction, string> = {
    pass: "pass three", first: "opening trick rules", avoid: "avoid hearts", queen: "Queen of Spades danger",
    break: "break hearts", moon: "stop the moon", score: "score a hand"
  };
  function loadExercise(action: string, nextSeed: () => number) {
    if (heartsMiniHands.some(hand => hand.action === action)) return { seed: 0 };
    if (isHeartsGuidedFollowUp(action)) return [heartsGuidedFollowUpStep(action)];
    if (isHeartsStrategyAction(action)) return heartsStrategySteps(action);
    const seed = nextSeed();
    if (action === "introduction" || action === "object") return heartsIntroductionSteps(seed);
    if (action === "pass") return { seed };
    const focus = focuses[action as Exclude<HeartsPracticeAction, "pass">];
    return heartsPracticeSteps(seed, focus);
  }
</script>

{#if $guided.seed !== null}
  <GuidedHandRun seed={$guided.seed} onNext={guided.start}>
    <HeartsGuidedHand seed={$guided.seed} {haptics} onBack={suggestion => leaveGuided("learn", suggestion)}
      onIndependentPlay={suggestion => leaveGuided("play", suggestion)} onLesson={openGuidedLesson} />
  </GuidedHandRun>
{:else if $feature.view === "hand" && $feature.session}
  {#if $feature.session.phase === "passing"}
    <HeartsPassing session={$feature.session} error={$feature.error} onBack={() => feature.openTable()}
      onSelect={feature.selectPass} onPass={feature.pass} />
  {:else}
    <HeartsHandView session={$feature.session} selectedCardId={$feature.selectedCardId} error={$feature.error}
      milestone={$latestMilestone?.matchId === $feature.session.matchId ? $latestMilestone?.milestone : undefined}
      {completedChallenges}
      dealing={$feature.dealing} automatic={$trickPace} onBack={() => feature.openTable()} onSelect={feature.select} onPlay={() => feature.play()}
      onNextTrick={feature.nextTrick} onNextHand={() => void feature.start(true)} onReplay={feature.replay} onReviewLesson={openGuidedLesson} />
  {/if}
{:else}
  <GameLearning {...services} definition={heartsDef} gameName="Hearts" tab={$feature.tab}
    reviewAdapter={heartsReviewAdapter}
    onGuidedPlay={guided.start} {guidedPractice}
    entry={$guided.entry ?? initialEntry} onEntryConsumed={consumeEntry}
    onIntroductionComplete={() => services.onCompleteStep(heartsIntroduction.id)}
    introductionRecommendation={onExploreBarbu ? { ...heartsIntroduction.recommendation, onOpen: onExploreBarbu } : undefined}
    onTab={feature.openTable} onSurfaceChange={fixed => { learningFixed = fixed; }}
    {loadExercise} exerciseTitle={action => isHeartsGuidedFollowUp(action) ? "From your guided hand"
      : action === "object" ? "Hearts basics" : isHeartsStrategyAction(action) ? heartsDef.learnSteps.find(step => step.action === action)!.title : `Hearts practice: ${names[action as HeartsPracticeAction]}`}
    drillTitle={step => step.title}
    resultMessage={(clean, action) => heartsLessonTakeaway(isHeartsGuidedFollowUp(action) ? action === "guided-avoid" ? "avoid" : "queen" : action, clean)}>
    {#snippet customExercise(context)}
      {@const miniHand = heartsMiniHands.find(hand => hand.action === context.action)}
      {#if miniHand}
        <HeartsMiniHand {context} entry={miniHand} />
      {:else}<HeartsPassExercise {context} />{/if}
    {/snippet}
    {#snippet play()}
      <PlayTabPanel table={heartsDef.table} {...heartsDef.playTabConfig}
        primaryDisabled={$feature.dealing} primaryWarning={$feature.error} onPrimary={() => void feature.start()}
        resumeLabel={$feature.saved ? "Continue Hearts" : undefined} resumeNote={$feature.saved ? `${savedHeartsRunSummary($feature.saved)} · ${savedOpponent.name} (${savedOpponent.difficulty})` : undefined}
        onResume={$feature.saved ? feature.resume : undefined}>
        <OpponentProfilePicker selected={$opponentPreference} onChange={opponentPreference.set} records={$matchRecords} />
        {#snippet afterActions()}
          <MatchChallengesPanel {...challengeProgress} />
          <MatchRecordsPanel opponent={opponentProfilePresentation($opponentPreference).title}
            entries={heartsPersonalRecords($matchRecords[$opponentPreference])} />
        {/snippet}
      </PlayTabPanel>
    {/snippet}
  </GameLearning>
{/if}
