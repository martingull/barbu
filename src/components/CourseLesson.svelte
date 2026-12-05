<script lang="ts">
  import type { Snippet } from "svelte";
  import { courseHasInteractiveExample, type CourseContent, type CourseStage } from "../lessons/courseTypes";
  import CardFace from "./CardFace.svelte";
  import { formatCardText } from "../presentation/cardDisplay";
  import type { Seat } from "../domain/types";
  import TablePlaySurface from "./TablePlaySurface.svelte";
  import LearningCoach from "./LearningCoach.svelte";
  import { learningGuide } from "../presentation/learningCharacters";
  import type { CardDisplayComparator } from "../presentation/cardOrdering";

  let { course, stage, onBack, onContinue, customExample, compareCards, seatLabels = {} }: {
    course: CourseContent; stage: CourseStage; onBack: () => void; onContinue: () => void; customExample?: Snippet<[CourseContent]>;
    compareCards?: CardDisplayComparator;
    seatLabels?: Partial<Record<Seat, string>>;
  } = $props();
  let copy = $derived(stage === "concept" ? course.concept : course.example);
  let points = $derived(stage === "example" ? course.example.sequence.map(step => ({ marker: step.label, text: step.text }))
    : course.concept.points);
  let singleHand = $derived(course.example.tableCards.length > 1 && new Set(course.example.tableCards.map(play => play.seat)).size === 1);
  let exampleCards = $derived(singleHand && compareCards
    ? [...course.example.tableCards].sort((left, right) => compareCards!(left.card, right.card)) : course.example.tableCards);
</script>

<TablePlaySurface flowLayout surfaceClassName="learning-play-surface learning-copy-surface"
  ariaLabel={`${course.contract} course content`} title={course.title}
  eyebrow={course.contract} statusLabel="Lesson" statusValue={stage === "concept" ? "Concept" : "Example"}
  showTable={stage === "example" && (!!customExample || course.example.tableCards.length > 0)}
  tableAriaLabel={course.example.ariaLabel} tableCards={course.example.tableCards}
  pendingBySeat={course.example.pendingBySeat} useCustomTable={singleHand || !!customExample}
  {seatLabels}
  panelAriaLabel="Lesson explanation" {onBack}>
  {#snippet summary()}
    <div class="learning-copy">
      <h2>{formatCardText(copy.heading)}</h2>
      <LearningCoach character={learningGuide(course.game)} message={copy.body} compact />
    </div>
  {/snippet}
  {#snippet table()}
    {#if customExample}
      {@render customExample(course)}
    {:else}
      <div class="learning-example-hand" aria-label={course.example.ariaLabel}>
        {#each exampleCards as play}
          <div><CardFace card={play.card} /></div>
        {/each}
      </div>
    {/if}
  {/snippet}
  {#snippet panel()}
    <ul class="learning-points" aria-label={`${course.contract} ${stage === "example" ? "trick sequence" : `${stage} points`}`}>
      {#each points as point}<li><span>{formatCardText(point.marker)}</span><strong>{formatCardText(point.text)}</strong></li>{/each}
    </ul>
    <div class="action-row">
      <button class="secondary-action" onclick={onBack} type="button">Table</button>
      <button class="primary-action" onclick={onContinue} type="button">
        {stage === "concept" ? courseHasInteractiveExample(course) ? "Play example" : "See example" : "Try cards"}
      </button>
    </div>
  {/snippet}
</TablePlaySurface>

<style>
  .learning-copy { flex: none; padding: 8px 0; color: #f7faf3; }
  h2 { margin: 0 0 8px; font-size: 1.1rem; line-height: 1.3; }
  .learning-points { display: grid; gap: 8px; padding: 0; margin: 0; list-style: none; }
  li { display: grid; grid-template-columns: 60px minmax(0, 1fr); gap: 8px; padding: 8px 0; border-bottom: 1px solid #ffffff26; }
  li span { color: #efb4a9; font-size: 0.75rem; overflow-wrap: anywhere; }
  li strong { color: #e7eee1; font-size: 0.82rem; line-height: 1.35; }
  .learning-example-hand { display: flex; align-items: center; justify-content: center; gap: 12px; height: 100%; }
  .learning-example-hand > div { width: 52px; max-width: 18%; }
</style>
