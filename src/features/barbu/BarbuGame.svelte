<script lang="ts">
  import GuidedHandRun from "../../components/GuidedHandRun.svelte";
  import { untrack } from "svelte";
  import GameLearning from "../GameLearning.svelte";
  import PlayTabPanel from "../../components/PlayTabPanel.svelte";
  import BarbuPlay from "./BarbuPlay.svelte";
  import BarbuPracticeHand from "./BarbuPracticeHand.svelte";
  import BarbuGuidedSetup from "./BarbuGuidedSetup.svelte";
  import BarbuContracts from "./BarbuContracts.svelte";
  import BarbuReview from "./BarbuReview.svelte";
  import DominoLessonTable from "./DominoLessonTable.svelte";
  import { barbuDef, barbuExitMiniHand } from "../../games/barbu";
  import BarbuMiniHand from "./BarbuMiniHand.svelte";
  import { barbuMiniTakeaway } from "../../lessons/barbu/miniHand";
  import { guidedLessons } from "../../lessons/catalog";
  import { barbuReviewAdapter } from "../../lessons/barbu/review";
  import { createBarbuPracticeLoader, barbuExerciseTitle, exerciseContract, isBarbuAttempt } from "./barbuLearning";
  import { savedPlayBarbuRunSummary } from "../../persistence/barbuSave";
  import type { FullHandContract } from "../../domain/types";
  import type { CourseContent } from "../../lessons/courseTypes";
  import type { FeatureServices, LearningEntry } from "../featureServices";
  import type { BarbuFeature } from "./barbuFeature";
  import { opponentProfilePresentation } from "../../presentation/opponentProfiles";
  import { barbuChallengeProgress, barbuPersonalRecords } from "./barbuProgression";

  let { feature, initialEntry, ...services }: FeatureServices & {
    feature: BarbuFeature; initialEntry?: LearningEntry;
  } = $props();
  let route = $state<"table" | "contracts" | "review" | "hand" | "guided-setup">("table");
  let entry = $state<LearningEntry | undefined>(untrack(() => initialEntry));
  let practice = $state<{ contract: FullHandContract; seed: number; guided?: boolean } | null>(null);
  let learningFixed = $state(false);
  const { opponentPreference, records, haptics } = untrack(() => feature);
  const loader = createBarbuPracticeLoader(() => typeof localStorage === "undefined" ? undefined : localStorage, () => services.nextSeed());
  const lessonEntries = guidedLessons.filter(lesson => lesson.contract !== "Domino");
  let attempts = $derived(services.history.filter(isBarbuAttempt).slice(0, 3));
  $effect(() => services.onSurfaceChange(route === "hand" || (route === "table"
    && ($feature.view === "hand" && $feature.session?.fullHand?.status !== "complete" &&
      $feature.session?.dominoHand?.status !== "complete" || learningFixed))));

  function table() { route = "table"; entry = undefined; learningFixed = false; feature.openTable(); }
  function leaveGuided(tab: "learn" | "play") { table(); feature.openTable(tab); }
  function learn(nextEntry: LearningEntry) { feature.openTable("learn"); entry = nextEntry; route = "table"; }
  function reviewLesson(action: string) {
    const step = barbuDef.learnSteps.find(step => step.lessonId === action);
    if (step) learn({ kind: "step", id: step.id });
    else learn({ kind: "exercise", action });
  }
  function standalone(contract: FullHandContract) {
    practice = { contract, seed: services.nextSeed() };
    route = "hand";
  }
  function nextGuidedHand() {
    if (practice?.guided) practice = { ...practice, seed: services.nextSeed() };
  }
</script>

{#snippet dominoTable(cards)}
  <DominoLessonTable {cards} label="Domino drill layout" />
{/snippet}
{#snippet dominoExample(course: CourseContent)}
  <DominoLessonTable cards={course.example.tableCards} label={course.example.ariaLabel} />
{/snippet}
{#if route === "guided-setup"}
  <BarbuGuidedSetup onBack={table}
    onStart={contract => { practice = { contract, seed: services.nextSeed(), guided: true }; route = "hand"; }} />
{:else if route === "contracts"}
  <BarbuContracts completedPathSteps={services.completedSteps} onBack={table} onStep={id => learn({ kind: "step", id })} />
{:else if route === "review"}
  <BarbuReview recentPlayBarbuAttempts={attempts} onBack={table}
    onExercise={action => learn({ kind: "exercise", action })}
    onComplete={() => {
      try { services.onCompleteStep("review"); }
      catch { /* Navigation remains available when progress cannot be saved. */ }
      table();
    }} />
{:else if route === "hand" && practice}
  <GuidedHandRun seed={practice.seed} onNext={nextGuidedHand}>
    <BarbuPracticeHand initialContract={practice.contract} initialSeed={practice.seed} nextSeed={services.nextSeed} {haptics}
      guided={practice.guided} onBack={table}
      onIndependentPlay={() => leaveGuided("play")}
      onLesson={reviewLesson} />
  </GuidedHandRun>
{:else if $feature.view === "hand"}
  <BarbuPlay {feature} onBack={table} onStandaloneHand={standalone} onReviewLesson={reviewLesson} />
{:else}
  <GameLearning {...services} definition={barbuDef} gameName="Barbu" tab={$feature.tab} {entry} {lessonEntries}
    reviewAdapter={barbuReviewAdapter}
    onEntryConsumed={() => { entry = undefined; }}
    onTab={feature.openTable} onSurfaceChange={fixed => { learningFixed = fixed; }}
    resources={[
      { id: "review-results", title: "Review results", summary: "Return to your previous contract decisions.", onClick: () => { route = "review"; } },
      { id: "reference", title: barbuDef.table.learn.referenceTitle, summary: barbuDef.table.learn.referenceSummary, onClick: services.onReference },
      { id: "contracts", title: "Barbu contracts", summary: "See the contract roster and what each table asks you to notice.", onClick: () => { route = "contracts"; } }
    ]}
    loadExercise={(action, _seed, fromCourse) => action === barbuExitMiniHand.action ? { seed: 0 } : loader.load(action, fromCourse)}
    onGuidedPlay={() => { learningFixed = false; route = "guided-setup"; }}
    exerciseTitle={barbuExerciseTitle} drillTitle={step => step.statusLabel ? step.title : step.contract}
    drillTopic={exerciseContract} drillTableFor={step => step.contract === "Domino" ? dominoTable : undefined}
    courseExampleFor={course => course.contract === "Domino" ? dominoExample : undefined}
    resultMessage={(clean, action) => action === barbuExitMiniHand.action ? barbuMiniTakeaway : clean
      ? "Clean session. Barbu is ready to raise the pressure." : "Use the next repetition to make the weak decision automatic."}>
    {#snippet customExercise(context)}
      {#key context.action}
        {#if context.action === barbuExitMiniHand.action}
        <BarbuMiniHand {context} />
        {:else}
        <BarbuPracticeHand initialContract="Domino" initialSeed={context.seed} nextSeed={services.nextSeed} {haptics} onBack={context.onBack} />
        {/if}
      {/key}
    {/snippet}
    {#snippet play()}
      <PlayTabPanel table={barbuDef.table} {...barbuDef.playTabConfig}
        primaryDisabled={$feature.dealing} primaryWarning={$feature.error} onPrimary={() => void feature.start()}
        resumeLabel={$feature.saved ? "Continue Play Barbu" : undefined}
        resumeNote={$feature.saved ? `${savedPlayBarbuRunSummary($feature.saved)} · ${opponentProfilePresentation($feature.saved.opponentProfile).difficulty}` : undefined}
        onResume={$feature.saved ? feature.resume : undefined}
        progression={{ selected: $opponentPreference, onChange: opponentPreference.set, records: $records,
          challenges: barbuChallengeProgress($records), entries: barbuPersonalRecords($records[$opponentPreference]),
          note: "All three opponents use the selected difficulty." }} />
    {/snippet}
  </GameLearning>
{/if}
