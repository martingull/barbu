<script lang="ts">
  import { untrack, type Snippet } from "svelte";
  import type { Seat, TableCard } from "../domain/types";
  import GameTableShell from "../components/GameTableShell.svelte";
  import LearnPanel, { type ActivityEntry } from "../components/LearnPanel.svelte";
  import CourseLesson from "../components/CourseLesson.svelte";
  import DrillScreen from "../components/DrillScreen.svelte";
  import DrillResultScreen from "../components/DrillResultScreen.svelte";
  import TablePlaySurface from "../components/TablePlaySurface.svelte";
  import { courseCatalog as defaultCourses } from "../lessons/courses";
  import { courseHasInteractiveExample, type CourseContent, type CourseStage } from "../lessons/courseTypes";
  import { drillDecision, type DrillStep, type DrillResult } from "../lessons/drillDecision";
  import type { GameDefinition } from "../games/gameRegistry";
  import { tableTabsFor, type LearnPathStep, type TableMode } from "../games/tableFactory";
  import type { CustomExerciseContext, FeatureServices, LearningEntry } from "./featureServices";
  import LearningCoach from "../components/LearningCoach.svelte";
  import PlayTabPanel from "../components/PlayTabPanel.svelte";
  import { learningGuide } from "../presentation/learningCharacters";
  import { createLearningSession, checkLearningAnswer, advanceLearningSession, type LearningSession } from "../domain/learningSession";
  import { drillDecisionReview, type DecisionReview } from "../lessons/decisionReview";
  import type { CardDisplayComparator } from "../presentation/cardOrdering";
  import { planLearningReview, type ReviewDecision } from "../domain/learningReview";
  import type { LearningReviewAdapter } from "../lessons/learningReview";
  import LearningReview from "./LearningReview.svelte";
  import type { GuidedHandRecommendation } from "../presentation/guidedLearning";

  let { definition, gameName, tab, onTab, play, customExercise, loadExercise, exerciseTitle, drillTitle, drillEyebrow, seatLabels = {}, resultMessage,
    entry, onEntryConsumed, onIntroductionComplete, onGuidedPlay, guidedPractice, introductionRecommendation, resources, lessonEntries = [], courseExampleFor, drillTableFor, drillTopic, compareCards, courses = defaultCourses, settings,
    completedSteps, learningEvidence = {}, nextSeed, onBack, onReference, onCompleteStep, onResetSteps, onExerciseComplete, onReviewComplete, onSurfaceChange, reviewAdapter, embeddedTable = false, activityEntry }: FeatureServices & {
    definition: GameDefinition; gameName: string; tab: TableMode; onTab: (tab: TableMode) => void;
    play?: Snippet; customExercise?: Snippet<[CustomExerciseContext]>;
    loadExercise: (action: string, nextSeed: () => number, fromCourse: boolean) => DrillStep[] | { seed: number };
    exerciseTitle: (action: string) => string; drillTitle: (step: DrillStep) => string; drillEyebrow?: string;
    seatLabels?: Partial<Record<Seat, string>>;
    resultMessage: (clean: boolean, action: string) => string;
    entry?: LearningEntry;
    onEntryConsumed?: () => void;
    onIntroductionComplete?: () => void;
    onGuidedPlay?: () => void;
    guidedPractice?: GuidedHandRecommendation;
    introductionRecommendation?: { title: string; summary: string; label: string; onOpen: () => void };
    resources?: Array<{ id: string; title: string; summary: string; onClick: () => void }>;
    lessonEntries?: Array<{ id: string; contract: string; title: string }>;
    courseExampleFor?: (course: CourseContent) => Snippet<[CourseContent]> | undefined;
    drillTableFor?: (step: DrillStep) => Snippet<[TableCard[]]> | undefined;
    drillTopic?: (action: string) => string;
    compareCards?: CardDisplayComparator;
    courses?: CourseContent[];
    settings?: Snippet;
    reviewAdapter?: LearningReviewAdapter;
    embeddedTable?: boolean;
    activityEntry?: ActivityEntry;
  } = $props();
  let view = $state<"table" | "course" | "drill" | "custom" | "result" | "review">("table");
  let reviewPlan = $state<ReviewDecision[]>([]);
  let reviewSeed = $state(0);
  let reviewFixed = $state(true);
  let suggestedReview = $derived(reviewAdapter && onReviewComplete ? planLearningReview(definition.learnSteps.map(step => ({
    id: step.id, title: step.title, action: step.exerciseAction ?? step.action,
    positions: reviewAdapter.positions[step.exerciseAction ?? step.action] ?? 0
  })), learningEvidence, completedSteps) : []);
  let course = $state<CourseContent | null>(null);
  let stage = $state<CourseStage>("concept");
  let action = $state("");
  let seed = $state(0);
  let drillSession = $state<LearningSession<DrillStep, DrillResult, DecisionReview> | null>(null);
  let steps = $derived(drillSession?.steps ?? []);
  let index = $derived(drillSession?.index ?? 0);
  let selected = $state("");
  let checked = $derived(drillSession?.phase === "feedback" ? selected : "");
  let customResults = $state<DrillResult[]>([]);
  let customReviews = $state<DecisionReview[]>([]);
  let results = $derived(drillSession?.results ?? customResults);
  let decisionReviews = $derived(drillSession?.reviews ?? customReviews);
  let error = $state("");
  let introduction = $state("");
  let activeStep = $state<LearnPathStep | null>(null);
  let miniHand = $derived(activeStep?.kind === "mini-hand");
  let exerciseComplete = $state(false);
  let exerciseFromCourse = $state(false);
  let completedCount = $derived(definition.learnSteps.filter(step => completedSteps[step.id]).length);
  let nextStep = $derived(definition.learnSteps.find(step => !completedSteps[step.id]));
  let pathComplete = $derived(!!activeStep && exerciseComplete && definition.learnSteps.length > 0 && !nextStep);
  let actions = $derived(Object.fromEntries(definition.practiceGroups.flatMap(group => group.entries ?? []).map(entry => [entry.action, () => startExercise(entry.action)])));
  let availableTabs = $derived(tableTabsFor(definition.table));
  let activeTab = $derived(availableTabs.some(available => available.id === tab) ? tab : definition.table.defaultTab);
  let hasPlay = $derived(availableTabs.some(available => available.id === "play"));
  $effect(() => { onSurfaceChange(view === "course" || view === "drill" || view === "custom" || (view === "review" && reviewFixed) || (view === "result" && !!introduction)); });
  let openedEntry: LearningEntry | undefined;
  $effect(() => {
    if (!entry || openedEntry === entry) return;
    openedEntry = entry;
    untrack(() => {
      const target = entry;
      if (target?.kind === "introduction") startExercise(target.action, false, target.title);
      else if (target?.kind === "exercise") startExercise(target.action);
      else {
        const step = target?.kind === "step" ? definition.learnSteps.find(step => step.id === target.id) : nextStep;
        if (step) startStep(step);
      }
      onEntryConsumed?.();
    });
  });

  function table() { view = "table"; course = null; activeStep = null; introduction = ""; error = ""; reviewPlan = []; }
  function startReview() {
    if (!suggestedReview.length || !reviewAdapter || !onReviewComplete) return;
    reviewPlan = [...suggestedReview]; reviewSeed = nextSeed(); reviewFixed = true; error = ""; view = "review";
  }
  function openPlay() { table(); if (hasPlay) onTab("play"); }
  function startStep(step: LearnPathStep, explanation = false) {
    introduction = "";
    activeStep = step;
    course = courses.find(item => item.game === definition.table.id && item.pathStepId === step.id) ?? null;
    if (step.decisionFirst && !explanation) startExercise(step.exerciseAction ?? step.action, true);
    else if (course) { stage = "concept"; view = "course"; }
    else startExercise(step.exerciseAction ?? step.action);
  }
  function practiceStep(step: LearnPathStep) {
    startStep(step, true);
    if (course) startExercise(course.practiceTarget.kind === "practice"
      ? course.practiceTarget.action : course.practiceTarget.lessonId, true);
  }
  function continuePath(step: LearnPathStep) {
    if (step.decisionFirst === false) startStep(step);
    else practiceStep(step);
  }
  function shortcutStep(step: LearnPathStep) {
    // Guided-only topics should not open a standalone full hand instead.
    if (step.lessonId && !lessonEntries.some(lesson => lesson.id === step.lessonId)) { practiceStep(step); return; }
    const exerciseAction = step.exerciseAction ?? step.action;
    const hasExercise = definition.practiceGroups.some(group => group.entries?.some(entry => entry.action === exerciseAction));
    if (!hasExercise && !step.lessonId) { practiceStep(step); return; }
    startExercise(hasExercise ? exerciseAction : step.lessonId!);
    activeStep = step;
    course = courses.find(item => item.game === definition.table.id && item.pathStepId === step.id) ?? null;
  }
  function continueCourse() {
    if (!course) return;
    if (stage === "concept" && !courseHasInteractiveExample(course)) stage = "example";
    else startExercise(course.practiceTarget.kind === "practice"
      ? course.practiceTarget.action : course.practiceTarget.lessonId, true);
  }
  function startExercise(nextAction: string, fromCourse = false, introductionTitle = "") {
    try {
      const exercise = loadExercise(nextAction, nextSeed, fromCourse);
      const nextSteps = Array.isArray(exercise) ? exercise : null;
      if (nextSteps && !nextSteps.length) throw Error("This exercise could not be loaded.");
      if (!nextSteps && !customExercise) throw Error("This exercise has no decision screen.");
      if (!fromCourse) {
        course = null;
        // Only an unambiguous topic can receive credit from a standalone exercise.
        const matches = definition.learnSteps.filter(step => (step.exerciseAction ?? step.action) === nextAction || step.lessonId === nextAction);
        activeStep = !introductionTitle && matches.length === 1 ? matches[0] : null;
        course = activeStep ? courses.find(item => item.game === definition.table.id && item.pathStepId === activeStep?.id) ?? null : null;
      }
      introduction = introductionTitle;
      action = nextAction;
      seed = Array.isArray(exercise) ? 0 : exercise.seed;
      const examples = fromCourse ? course?.example.interactiveSteps ?? [] : [];
      drillSession = nextSteps ? createLearningSession([...examples, ...nextSteps]) : null;
      selected = "";
      customResults = [];
      customReviews = [];
      exerciseComplete = false;
      exerciseFromCourse = fromCourse;
      error = "";
      view = nextSteps ? "drill" : "custom";
    } catch (cause) { error = cause instanceof Error ? cause.message : "This exercise could not be loaded."; }
  }
  function check() {
    const card = steps[index].trick.hand.find(card => card.id === selected);
    if (!card || !drillSession) return;
    drillSession = checkLearningAnswer(drillSession, drillDecision(steps[index], card).result,
      drillDecisionReview(steps[index], card, seatLabels));
  }
  function retry() {
    const step = activeStep, lesson = course;
    startExercise(action, exerciseFromCourse);
    activeStep = step;
    course = lesson;
  }
  function finish() {
    if (view !== "drill") return;
    exerciseComplete = drillSession?.phase === "complete";
    try { if (results.length) onExerciseComplete(results); } catch { /* Review remains available without storage. */ }
    if (introduction && exerciseComplete) {
      try { onIntroductionComplete?.(); } catch { /* Completion remains visible without storage. */ }
    }
    completeTopic();
    view = "result";
  }
  function completeTopic() {
    if (!exerciseComplete || !activeStep) return;
    try { onCompleteStep(activeStep.id, results); }
    catch { /* The result remains usable when progress cannot be saved. */ }
  }
  function finishCustom(decisions: DrillResult[] = [], reviews: DecisionReview[] = []) {
    if (view !== "custom") return;
    customResults = decisions;
    customReviews = reviews;
    try { if (results.length) onExerciseComplete(results); } catch { /* Results remain available without storage. */ }
    exerciseComplete = true;
    completeTopic();
    view = "result";
  }
  function next() {
    if (view !== "drill" || !drillSession || drillSession.phase !== "feedback") return;
    drillSession = advanceLearningSession(drillSession);
    if (drillSession.phase === "complete") { finish(); return; }
    selected = "";
  }
</script>

{#if view === "review" && reviewAdapter && onReviewComplete}
  {#key reviewPlan}
    <LearningReview plan={reviewPlan} adapter={reviewAdapter} seed={reviewSeed} coach={learningGuide(definition.table.id)}
      {customExercise} {seatLabels} {drillTableFor} {compareCards} onComplete={onReviewComplete} onBack={table} onPlay={hasPlay ? openPlay : undefined}
      onContinue={nextStep ? () => continuePath(nextStep!) : undefined}
      onRetry={startReview} canRetry={suggestedReview.length > 0} onSurfaceChange={fixed => { reviewFixed = fixed; }} />
  {/key}
{:else if view === "course" && course}
  <CourseLesson {course} {stage} {compareCards} {seatLabels} customExample={courseExampleFor?.(course)} onBack={table} onContinue={continueCourse} />
{:else if view === "drill"}
  <DrillScreen step={steps[index]} selectedCardId={selected} checkedCardId={checked} {results} total={steps.length} {index}
    coach={introduction ? "barbu" : learningGuide(definition.table.id)}
    title={drillTitle(steps[index])} eyebrow={introduction || (drillEyebrow ?? exerciseTitle(action))} topic={drillTopic?.(action) ?? gameName}
    customTable={drillTableFor?.(steps[index])} {seatLabels} onBack={table}
    allowEarlyFinish={!introduction} finishLabel={introduction ? "Finish introduction" : "Finish topic"}
    onSelect={card => { if (!checked) selected = card.id; }} onCheck={check} onNext={next} onFinish={finish} />
{:else if view === "custom" && customExercise}
  {@render customExercise({ action, seed, coach: learningGuide(definition.table.id), fromCourse: exerciseFromCourse, onBack: table,
    onOpenExercise: nextAction => startExercise(nextAction), onComplete: finishCustom })}
{:else if view === "result" && introduction}
  <TablePlaySurface flowLayout surfaceClassName="learning-copy-surface" showTable={false} title={introduction} ariaLabel="Introduction result"
    statusLabel="Decisions" statusValue={`${results.length} / ${steps.length}`} onBack={table}
    tableAriaLabel="Introduction table" tableCards={[]} panelAriaLabel="Introduction summary">
    {#snippet panel()}
      <p class="result" role="status">{results.length === steps.length ? "Introduction complete." : "Introduction paused."}</p>
      <LearningCoach character="barbu" compact message={`${results.filter(result => result.clean).length} of ${results.length} decisions matched the lesson's goal. ${results.every(result => result.clean) ? "Take a seat for a full game, or continue learning with me." : "Look back at the feedback, then try another hand together."}`} />
      <div class="action-row">
        <button class="secondary-action" onclick={table} type="button">Learn {gameName}</button>
        {#if hasPlay}<button class="secondary-action" onclick={openPlay} type="button">Go to Play</button>{/if}
      </div>
      {#if results.length === steps.length && introductionRecommendation}
        <section class="next-game" aria-label="Explore another game">
          <div><h2>{introductionRecommendation.title}</h2><p>{introductionRecommendation.summary}</p></div>
          <button class="secondary-action" onclick={introductionRecommendation.onOpen} type="button">{introductionRecommendation.label}</button>
        </section>
      {/if}
    {/snippet}
  </TablePlaySurface>
{:else if view === "result"}
  <DrillResultScreen title={activeStep?.title ?? exerciseTitle(action)} {results} complete={exerciseComplete}
    {decisionReviews} {compareCards}
    completedPath={pathComplete ? gameName : undefined}
    coach={learningGuide(definition.table.id)}
    kind={miniHand ? "Mini-hand" : activeStep ? "Topic" : "Exercise"}
    total={steps.length} onBack={table} review={course?.review}
    message={pathComplete && hasPlay ? "You've covered the foundations. Put them into practice in Play, and revisit lessons whenever you need a reminder."
      : results.length || miniHand ? resultMessage(results.every(result => result.clean), action) : "Try this skill in a full hand, or continue learning."}>
    {#snippet actions()}
      {#if pathComplete && hasPlay}<button class="primary-action" onclick={openPlay} type="button">Go to Play</button>{/if}
      <button class="secondary-action" onclick={retry} type="button">Try again</button>
      {#if exerciseComplete && nextStep}
        <button class="primary-action" onclick={() => continuePath(nextStep!)} type="button">Next lesson</button>
      {/if}
    {/snippet}
    {#snippet playAction()}
      {#if !pathComplete && hasPlay}<button class="secondary-action" onclick={openPlay} type="button">Go to Play</button>{/if}
    {/snippet}
  </DrillResultScreen>
{:else}
  {#snippet tableContent()}
    {#if settings}{@render settings()}{/if}
    {#if activeTab === "learn"}
      <LearnPanel table={definition.table} steps={definition.learnSteps} {completedSteps} {learningEvidence} {completedCount} {nextStep} {guidedPractice}
        review={suggestedReview.length ? { count: suggestedReview.length, titles: [...new Set(suggestedReview.map(decision => decision.title))], onStart: startReview } : undefined}
        actions={resources ?? [{ id: "reference", title: definition.table.learn.referenceTitle, summary: definition.table.learn.referenceSummary, onClick: onReference }]}
        {lessonEntries}
        onStepSelect={step => startStep(step)} onStepRead={step => startStep(step, true)} onStepPractice={shortcutStep} onReset={() => onResetSteps(definition.learnSteps.map(step => step.id))}
        groups={definition.practiceGroups} exerciseActions={actions} {activityEntry} />
    {:else if activeTab === "guided" && onGuidedPlay}
      <PlayTabPanel table={definition.table} mode="guided" actionAriaLabel="Guided actions"
        groupAriaLabel="Guided hand" groupEyebrow="Practice hand" primaryLabel="Start guided hand" onPrimary={onGuidedPlay}
        footerNote="Your saved game stays separate." />
    {:else if play}{@render play()}{/if}
  {/snippet}
  {#if embeddedTable}
    {@render tableContent()}
  {:else}
    <GameTableShell table={definition.table} {activeTab} {onBack} onTabSelect={onTab}>
      {@render tableContent()}
    </GameTableShell>
  {/if}
{/if}
{#if error}<p class="outcome warning" role="alert">{error}</p>{/if}

<style>
  .next-game { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 16px; padding-top: 16px; border-top: 1px solid #ffffff26; }
  .next-game > div { flex: 1 1 190px; min-width: 0; }
  .next-game h2 { margin: 0; font-size: 1rem; line-height: 1.3; }
  .next-game p { margin: 6px 0 0; color: #c8d8ca; font-size: 0.875rem; line-height: 1.4; }
  .next-game button { min-height: 44px; }
</style>
