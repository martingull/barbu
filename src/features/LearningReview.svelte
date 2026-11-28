<script lang="ts">
  import { untrack, type Snippet } from "svelte";
  import DrillScreen from "../components/DrillScreen.svelte";
  import DrillResultScreen from "../components/DrillResultScreen.svelte";
  import { createLearningSession, checkLearningAnswer, advanceLearningSession } from "../domain/learningSession";
  import type { ReviewDecision, ReviewResult } from "../domain/learningReview";
  import { drillDecision, type DrillStep, type DrillResult } from "../lessons/drillDecision";
  import { drillDecisionReview, type DecisionReview } from "../lessons/decisionReview";
  import type { LearningReviewAdapter } from "../lessons/learningReview";
  import type { LearningCharacterId } from "../presentation/learningCharacters";
  import type { CustomExerciseContext } from "./featureServices";
  import type { Seat, TableCard } from "../domain/types";
  import type { CardDisplayComparator } from "../presentation/cardOrdering";
  type Entry = ReviewDecision & { followUp?: never };
  let { plan, adapter, seed, coach, seatLabels = {}, customExercise, drillTableFor, compareCards, onComplete, onBack, onPlay, onContinue, onRetry, canRetry, onSurfaceChange }: {
    plan: ReviewDecision[]; adapter: LearningReviewAdapter; seed: number; coach: LearningCharacterId;
    seatLabels?: Partial<Record<Seat, string>>;
    customExercise?: Snippet<[CustomExerciseContext]>;
    drillTableFor?: (step: DrillStep) => Snippet<[TableCard[]]> | undefined;
    compareCards?: CardDisplayComparator;
    onComplete: (results: ReviewResult[]) => void; onBack: () => void; onPlay?: () => void;
    onContinue?: () => void; onRetry: () => void; canRetry: boolean; onSurfaceChange: (fixed: boolean) => void;
  } = $props();
  let session = $state(untrack(() => createLearningSession<Entry, DrillResult, DecisionReview>(plan)));
  let selected = $state("");
  let error = $state("");
  let recorded = false;
  let entry = $derived(session.steps[session.index]);
  let loaded = $derived.by(() => {
    try { return { exercise: adapter.load(entry, seed) }; }
    catch { return { error: "This review position could not be loaded. Your lessons and saved game have not changed." }; }
  });
  let drill = $derived(loaded.exercise && "trick" in loaded.exercise ? loaded.exercise : null);
  let custom = $derived(loaded.exercise && !("trick" in loaded.exercise) ? loaded.exercise : null);
  let topics = $derived([...new Set(plan.map(decision => decision.skillId))].map(id => ({
    id, title: plan.find(decision => decision.skillId === id)!.title,
    total: plan.filter(decision => decision.skillId === id).length,
    correct: session.results.filter((result, index) => plan[index].skillId === id && result.clean).length
  })));
  $effect(() => onSurfaceChange(session.phase !== "complete"));

  function check() {
    if (!drill || session.phase !== "answer") return;
    const card = drill.trick.hand.find(card => card.id === selected);
    if (!card) return;
    session = checkLearningAnswer(session, drillDecision(drill, card).result, drillDecisionReview(drill, card, seatLabels));
  }
  function next() {
    if (session.phase !== "feedback") return;
    session = advanceLearningSession(session);
    selected = "";
    if (session.phase === "complete" && !recorded) {
      recorded = true;
      try { onComplete(session.results.map((result, index) => ({ ...plan[index], clean: result.clean }))); }
      catch { error = "Your review is complete, but its result could not be saved."; }
    }
  }
  function finishCustom(expectedIndex: number, results: DrillResult[] = [], reviews: DecisionReview[] = []) {
    if (session.phase !== "answer" || session.index !== expectedIndex) return;
    if (results.length !== 1 || reviews.length !== 1) { error = "This review needs one completed decision."; return; }
    session = checkLearningAnswer(session, results[0], reviews[0]);
    next();
  }
</script>

{#if session.phase === "complete"}
  <DrillResultScreen title="Practise what you missed" kind="Review" complete total={plan.length}
    results={session.results} decisionReviews={session.reviews} {coach} {compareCards} onBack={onBack}
    message={session.results.every(result => result.clean)
      ? "You met the goal in these review positions. Take this practice into a game, or continue learning."
      : "Some decisions still need practice. Look through the explanations, then try another short review."}>
    {#snippet summary()}
      <section class="review-topics" aria-label="Skills reviewed">
        {#each topics as topic}<p><strong>{topic.title}</strong><span>{topic.correct} / {topic.total} matched the goal</span></p>{/each}
      </section>
    {/snippet}
    {#snippet actions()}
      {#if onContinue}<button class="primary-action" onclick={onContinue} type="button">Continue lesson</button>
      {:else if onPlay}<button class="primary-action" onclick={onPlay} type="button">Go to Play</button>{/if}
      {#if canRetry}<button class="secondary-action" onclick={onRetry} type="button">More review</button>{/if}
    {/snippet}
    {#snippet playAction()}{#if onContinue && onPlay}<button class="secondary-action" onclick={onPlay} type="button">Go to Play</button>{/if}{/snippet}
  </DrillResultScreen>
{:else if loaded.error || error}
  <p class="outcome warning" role="alert">{loaded.error ?? error}</p>
  <button class="secondary-action" onclick={onBack} type="button">Back to Learn</button>
{:else if drill}
  <DrillScreen step={drill} title={entry.title} eyebrow="Practise what you missed" topic={entry.title} {coach} {seatLabels}
    customTable={drillTableFor?.(drill)}
    selectedCardId={selected} checkedCardId={session.phase === "feedback" ? selected : ""}
    results={session.results} index={session.index} total={plan.length} allowEarlyFinish={false} finishLabel="Finish review"
    onSelect={card => { if (session.phase === "answer") selected = card.id; }} onCheck={check} onNext={next} onFinish={() => {}} {onBack} />
{:else if custom && customExercise}
  {#key session.index}
    {@const decisionIndex = session.index}
    {@render customExercise({ action: entry.action, seed: custom.seed, fromCourse: false, coach,
      review: { position: custom.position, index: decisionIndex, total: plan.length }, onBack,
      onComplete: (results, reviews) => finishCustom(decisionIndex, results, reviews) })}
  {/key}
{/if}
{#if error && session.phase === "complete"}<p class="outcome warning" role="alert">{error}</p>{/if}

<style>
  .review-topics { margin: 12px 0; border-block: 1px solid #ffffff26; }
  .review-topics p { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 12px; padding: 10px 0; margin: 0; font-size: 0.875rem; }
  .review-topics p + p { border-top: 1px solid #ffffff1a; }
  .review-topics span { color: #cedbd3; }
</style>
