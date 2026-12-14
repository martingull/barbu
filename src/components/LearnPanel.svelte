<script module lang="ts">
  import type { Snippet } from "svelte";
  import type { PracticeEntry } from "../games/tableFactory";

  export type ActivityEntry = Snippet<[PracticeEntry, () => void]>;
</script>

<script lang="ts">
  import { tableTabsFor, type GameTableDefinition, type LearnPathStep, type PracticeGroup } from "../games/tableFactory";
  import LearningCoach from "./LearningCoach.svelte";
  import GuidedPracticeLink from "./GuidedPracticeLink.svelte";
  import type { GuidedHandRecommendation } from "../presentation/guidedLearning";
  import { learningGuide } from "../presentation/learningCharacters";
  import { needsLearningReview, type LearningEvidence } from "../domain/learningEvidence";
  import { formatCardText } from "../presentation/cardDisplay";
  import ChevronRight from "@lucide/svelte/icons/chevron-right";

  type LearnAction = { id: string; title: string; summary: string; onClick: () => void };
  type Props = {
    table: GameTableDefinition;
    steps: LearnPathStep[];
    completedSteps: Record<string, boolean>;
    learningEvidence?: LearningEvidence;
    completedCount: number;
    nextStep?: LearnPathStep;
    actions?: LearnAction[];
    onStepSelect: (step: LearnPathStep) => void;
    onStepPractice: (step: LearnPathStep) => void;
    onStepRead?: (step: LearnPathStep) => void;
    onReset: () => void;
    guidedPractice?: GuidedHandRecommendation;
    groups: PracticeGroup[];
    exerciseActions: Record<string, () => void>;
    activityEntry?: ActivityEntry;
    lessonEntries?: Array<{ id: string; contract: string; title: string }>;
    review?: { count: number; titles: string[]; onStart: () => void };
  };

  let { table, steps, completedSteps, learningEvidence = {}, completedCount, nextStep, actions = [], onStepSelect, onStepPractice, onStepRead, onReset,
    groups, exerciseActions, activityEntry, lessonEntries = [], review, guidedPractice }: Props = $props();
  let firstStep = $derived(steps.find(step => step.action !== "planned"));
  let orderedActions = $derived([...actions].sort((a, b) => Number(b.id === "reference") - Number(a.id === "reference")));
  let exercises = $derived(groups.flatMap(group => group.entries ?? []));
  let extraExercises = $derived(exercises.filter(entry => !steps.some(step => (step.exerciseAction ?? step.action) === entry.action)));
  let currentStep = $derived(nextStep ?? firstStep);
  let progress = $derived(steps.length ? Math.min(100, completedCount / steps.length * 100) : 0);
  let revisit = $derived(steps.find(step => completedSteps[step.id] && needsLearningReview(learningEvidence[step.id])));
  let finished = $derived(steps.length > 0 && completedCount === steps.length);
  let welcome = $derived(finished ? review ? `You have finished the path. Try ${review.count} decisions from topics that needed more practice.` : revisit ? `You have finished the path. Let's revisit ${revisit.title} before your next game.`
    : "You have finished the path. Take a seat for a full game, or revisit a lesson."
    : currentStep?.summary ?? table.tabs.learn.intro.summary);
</script>

<div aria-label="Learn" class="barbu-tab-panel learn-panel" class:activity-menu={!steps.length} id={table.tabs.learn.panelId} role={tableTabsFor(table).length > 1 ? "tabpanel" : "region"}>
  {#if actions.length}
    <section class="learn-section learn-resources" aria-label="Learning resources">
      {#each orderedActions as action}
        <button class="learn-topic" onclick={action.onClick} type="button">
          <strong>{action.title}</strong><small>{formatCardText(action.summary)}</small>
        </button>
      {/each}
    </section>
  {/if}
  {#if steps.length || !activityEntry}<section class="learn-start" aria-label="Continue learning">
    {#if steps.length}<p class="next-topic">{finished ? "Learning path complete" : "Next lesson"}</p>{/if}
    {#if !finished}<h2>{currentStep?.title ?? table.learn.pathTitle}</h2>{/if}
    <LearningCoach character={learningGuide(table.id)} message={welcome} compact />
    {#if finished}
      {#if review}<button class="drill-action" onclick={review.onStart} type="button">Practise what you missed</button>
      {:else if revisit}<button class="drill-action" onclick={() => onStepPractice(revisit!)} type="button">Revisit lesson</button>{/if}
      <button class="reset-lessons" onclick={onReset} type="button">Reset lessons</button>
    {:else if currentStep}
      <button class="drill-action" onclick={() => currentStep && onStepSelect(currentStep)} type="button">
        {completedCount ? "Continue lesson" : "Start lesson"}
      </button>
    {/if}
  </section>{/if}

  {#if review}
    <div class="review-entry" aria-label="Personalised review">
      {#if !finished}<button class="secondary-action" onclick={review.onStart} type="button">Practise what you missed</button>{/if}
      <p>{review.count} decisions · {review.titles.join(" · ")}</p>
    </div>
  {/if}

  {#if guidedPractice}<GuidedPracticeLink recommendation={guidedPractice} inLearn />{/if}

  <section class="learn-section" aria-label="Choose a topic">
    {#if steps.length}
    <h2>Learning path</h2>
      <div class="course-progress" aria-label={table.learn.progressAriaLabel}>
        <span>{completedCount} / {steps.length} complete</span>
        <div class="progress-track" role="progressbar" aria-label="Lessons completed" aria-valuenow={completedCount} aria-valuemin={0} aria-valuemax={steps.length}><div class="progress-fill" style={`width: ${progress}%`}></div></div>
      </div>
      <div class="learn-topic-list" aria-label={table.learn.pathAriaLabel}>
        {#each steps as step, index}
          {@const exercise = exercises.find(entry => entry.action === (step.exerciseAction ?? step.action))}
          {@const lesson = lessonEntries.find(entry => entry.id === step.lessonId)}
          {@const evidence = learningEvidence[step.id]}
          <div class="learn-skill" data-skill={step.id} class:path-end={index === steps.length - 1} class:current={step.id === nextStep?.id} class:finished={completedSteps[step.id]}>
          <button class="learn-topic lesson-topic" class:complete={completedSteps[step.id]}
            aria-current={step.id === nextStep?.id ? "step" : undefined}
            disabled={step.action === "planned"} onclick={() => onStepSelect(step)} type="button">
            <span class="lesson-number">{index + 1}</span>
            <span><strong>{step.title}</strong><small>{formatCardText(step.summary)}</small></span>
            <span class="lesson-status">
              {#if step.kind === "mini-hand"}<span class="lesson-format">Mini-hand</span> · {/if}
              {completedSteps[step.id] ? "Complete" : step.action === "planned" ? "Planned" : step.id === nextStep?.id ? "Next" : "Explore"}
              {#if completedSteps[step.id] && evidence}<span class="skill-evidence"> · {evidence.correct}/{evidence.total} on last attempt · {needsLearningReview(evidence) ? "Revisit" : evidence.correct === evidence.total ? "Goal met" : "Reviewed"}
                {#if evidence.review} · Review {evidence.review.correct}/{evidence.review.total}{/if}</span>{/if}
            </span>
          </button>
          {#if step.action !== "planned" && step.kind !== "mini-hand"}
            <button class="exercise-shortcut" aria-label={`${step.decisionFirst ? "Read lesson" : "Try cards"}: ${exercise?.title ?? lesson?.contract ?? step.title}`}
              onclick={() => step.decisionFirst && onStepRead ? onStepRead(step) : onStepPractice(step)} type="button">{step.decisionFirst ? "Read lesson" : "Try cards"}</button>
          {/if}
          </div>
        {/each}
        {#each extraExercises as entry}
          <div class="learn-skill" data-skill={entry.id}>
            <button class="learn-topic" onclick={() => exerciseActions[entry.action]?.()} type="button">
              <strong>{entry.title}</strong><small>{formatCardText(entry.summary)}</small>
            </button>
          </div>
        {/each}
      </div>
    {:else}
      <div class="activity-groups" class:custom-activity-menu={activityEntry} aria-label={table.learn.pathAriaLabel}>
        {#each groups as group}
          <section class="learn-section activity-group" aria-label={group.ariaLabel}>
            <div class="activity-heading">
              <h2>{group.title}</h2>
              {#if group.detail}<span>{group.detail}</span>{/if}
            </div>
            <div class="learn-topic-list">
              {#each group.entries ?? [] as entry}
                {@const open = () => exerciseActions[entry.action]?.()}
                {#if activityEntry}{@render activityEntry(entry, open)}
                {:else}<div class="learn-skill" data-skill={entry.id}>
                  <button class="learn-topic activity-topic" onclick={open} type="button">
                    <span class="activity-symbol" aria-hidden="true"><ChevronRight size={18} strokeWidth={2} /></span>
                    <span><strong>{entry.title}</strong><small>{formatCardText(entry.summary)}</small></span>
                  </button>
                </div>{/if}
              {/each}
            </div>
          </section>
        {/each}
      </div>
    {/if}
  </section>

</div>

<style>
  .learn-start, .learn-section { display: grid; gap: 8px; min-width: 0; }
  .learn-start { padding: 12px 0 16px; }
  .learn-section { padding: 12px 0; }
  h2 { margin: 0; color: #f7faf3; font-size: 1rem; line-height: 1.3; }
  .next-topic { margin: 0; color: #dbe7d1; font-size: 0.75rem; font-weight: 700; }
  .learn-topic-list { display: grid; min-width: 0; }
  .learn-skill { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); align-items: center; min-width: 0; }
  .learn-skill:has(.lesson-number)::before { content: ""; position: absolute; left: 18px; width: 2px; top: 0; bottom: 0; background: #6e9382; pointer-events: none; }
  .learn-skill:first-child::before { top: 50%; }
  .learn-skill.path-end::before { bottom: 50%; }
  .learn-skill:has(.exercise-shortcut) { grid-template-columns: minmax(0, 1fr) 64px; gap: 8px; }
  .learn-skill .learn-topic { position: relative; border-bottom: 0; padding-block: 16px; }
  .activity-menu .learn-start { border-bottom: 1px solid #ffffff26; }
  .activity-menu > .learn-section { padding-top: 0; }
  .activity-groups { display: grid; gap: 20px; min-width: 0; }
  .activity-group { padding: 0; }
  .activity-heading { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 12px; }
  .activity-heading span { color: #b9d2c4; font-size: .75rem; font-weight: 700; }
  .activity-group + .activity-group { border-top: 1px solid #ffffff26; padding-top: 16px; }
  .custom-activity-menu { gap: 14px; }
  .custom-activity-menu .activity-group { gap: 5px; }
  .custom-activity-menu .activity-group + .activity-group { padding-top: 12px; }
  .activity-group .learn-skill + .learn-skill { border-top: 1px solid #ffffff1a; }
  .activity-topic { grid-template-columns: 36px minmax(0, 1fr); align-items: center; column-gap: 12px; }
  .exercise-shortcut { justify-self: end; min-height: 44px; padding: 8px 2px; border: 0; background: transparent; color: #f5f1cf; font-size: 0.8rem; text-decoration: underline; }
  .learn-topic {
    display: grid; gap: 4px; width: 100%; min-width: 0; min-height: 48px;
    padding: 12px 2px; border: 0; border-bottom: 1px solid #ffffff26;
    border-radius: 0; background: transparent; color: #f7faf3; text-align: left;
    overflow-wrap: anywhere;
  }
  .learn-topic:hover { background: #ffffff0a; }
  .learn-topic:focus-visible { outline: 2px solid #f5f1cf; outline-offset: 2px; }
  .learn-topic strong { display: block; font-size: 0.94rem; line-height: 1.3; }
  .learn-topic small { display: block; color: #c1d1bf; font-size: 0.8rem; line-height: 1.4; }
  .lesson-topic { grid-template-columns: 36px minmax(0, 1fr); gap: 5px 12px; align-items: center; }
  .lesson-number, .activity-symbol { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; border: 2px solid #819c8e; background: #173c2e; color: #e5eee7; font-size: 0.85rem; font-weight: 700; }
  .lesson-number { grid-row: 1 / 3; }
  .current .lesson-number { background: #e7c766; color: #15291e; border-color: #e7c766; box-shadow: 0 0 0 4px #e7c76622; }
  .finished .lesson-number { border-color: #8ccfca; background: #244b45; color: #c6f2ed; }
  .lesson-status { grid-column: 2; font-size: 0.72rem; color: #f5f1cf; line-height: 1.5; }
  .lesson-format { color: #a8d8c1; font-weight: 700; white-space: nowrap; }
  .skill-evidence { color: #cedbd3; }
  .complete .lesson-status { color: #9edab8; }
  .learn-resources { border-top: 1px solid #ffffff26; }
  .reset-lessons { justify-self: start; padding: 8px 0; min-height: 44px; border: 0; background: transparent; color: #c1d1bf; text-decoration: underline; }
  .review-entry { display: grid; gap: 8px; min-width: 0; padding-bottom: 16px; }
  .review-entry button { min-height: 44px; white-space: normal; }
  .review-entry p { margin: 0; font-size: 0.8rem; color: #cedbd3; line-height: 1.4; overflow-wrap: anywhere; }
</style>
