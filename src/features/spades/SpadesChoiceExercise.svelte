<script lang="ts">
  import { partnershipSeatLabel, partnershipSeatLabels } from "../../presentation/cardDisplay";
  import { untrack } from "svelte";
  import TablePlaySurface from "../../components/TablePlaySurface.svelte";
  import CardChoiceHand from "../../components/CardChoiceHand.svelte";
  import ExerciseFeedback from "../../components/ExerciseFeedback.svelte";
  import { createLearningSession, checkLearningAnswer, advanceLearningSession } from "../../domain/learningSession";
  import { spadesChoiceSteps, spadesChoiceDecision, type SpadesChoiceStep, type SpadesChoiceTopic } from "../../lessons/spades/choices";
  import { spadesChoiceReviewStep } from "../../lessons/spades/review";
  import type { DrillResult } from "../../lessons/drillDecision";
  import type { DecisionReview } from "../../lessons/decisionReview";
  import type { CustomExerciseContext } from "../featureServices";
  let { context }: { context: CustomExerciseContext } = $props();
  const scoringSeats = ["You", "Tutor"] as const;
  let session = $state(untrack(() => createLearningSession<SpadesChoiceStep, DrillResult, DecisionReview>(context.review
    ? [spadesChoiceReviewStep(context.action, context.review.position)] : spadesChoiceSteps(context.action as SpadesChoiceTopic))));
  let selected = $state("");
  let step = $derived(session.steps[session.index]);
  let checked = $derived(session.phase === "feedback");
  let decision = $derived(checked ? spadesChoiceDecision(step, selected) : null);
  function check() {
    if (checked || !step.options.some(option => option.id === selected)) return;
    const answer = spadesChoiceDecision(step, selected);
    session = checkLearningAnswer(session, answer.result, answer.review);
  }
  function next() {
    if (!checked) return;
    session = advanceLearningSession(session);
    if (session.phase === "complete") context.onComplete(session.results, session.reviews);
    else selected = "";
  }
</script>

<TablePlaySurface flowLayout stableFeedback showTable={step.table.length > 0} surfaceClassName="learning-play-surface spades-choice-surface"
  ariaLabel="Spades choice exercise" title={step.title} eyebrow={context.review ? "Practise what you missed" : "Spades"} onBack={context.onBack}
  statusLabel="Decision" statusValue={`${(context.review?.index ?? session.index) + 1} of ${context.review?.total ?? session.steps.length}`}
  tableAriaLabel="Completed Spades trick" seatLabels={partnershipSeatLabels} tableCards={step.table} panelAriaLabel="Spades exercise choices">
  {#snippet summary()}
    {#if step.score}
      <div class="score-position" aria-label="Spades scoring position">
        <div><strong>Player</strong><strong>Bid</strong><strong>Books</strong></div>
        {#each scoringSeats as seat}
          <div><span>{partnershipSeatLabel(seat)}</span><span>{step.score.bids[seat] === 0 ? "Nil" : step.score.bids[seat]}</span><span>{step.score.tricks[seat]}</span></div>
        {/each}
        <p>Bags carried in: {step.score.carriedBags}</p>
      </div>
    {:else if step.tableBids}
      <div class="bid-position" aria-label="Spades table bids">
        {#each (["You", "Tutor", "Left", "Right"] as const) as seat}
          <div><span>{partnershipSeatLabel(seat)}</span><strong>{step.tableBids[seat]}</strong></div>
        {/each}
      </div>
    {:else if step.comparison}
      <div class="score-position comparison-position" aria-label="Spades final-book position">
        <div><strong>Side</strong><strong>Bid</strong><strong>Won</strong><strong>Bags in</strong></div>
        {#each [{ name: "Us", ...step.comparison.player }, { name: "Them", ...step.comparison.opponents }] as side}
          <div><span>{side.name}</span><span>{side.bid}</span><span>{side.won}</span><span>{side.bags}</span></div>
        {/each}
      </div>
    {/if}
  {/snippet}
  {#snippet panel()}
    <ExerciseFeedback coach={context.coach} reserveSpace eyebrow="Spades" title={step.title}
      result={checked ? "" : step.prompt} teaching={checked ? { stage: step.teaching!.stage } : step.teaching}
      explanation={decision?.explanation} breakdown={checked ? step.breakdown : undefined}
      outcome={decision ? decision.result.clean ? "Good" : "Risky" : ""} warning={decision ? !decision.result.clean : false} />
    {#if step.hand.length}
      <CardChoiceHand cards={step.hand} readonly ariaLabel="Your Spades bidding exercise hand" className="hand full-hand-cards"
        cardClassName="card hand-card full-hand-card" onSelect={() => {}} />
    {/if}
    <div class="spades-choice-options" role="group" aria-label="Spades answer choices">
      {#each step.options as option}
        <button class="secondary-action" type="button" disabled={checked} aria-pressed={selected === option.id}
          onclick={() => { selected = option.id; }}>{option.label}</button>
      {/each}
    </div>
    <div class="action-row">
      <button class="secondary-action" onclick={context.onBack} type="button">Table</button>
      {#if checked}<button class="primary-action" onclick={next} type="button">{context.review ? context.review.index === context.review.total - 1 ? "Finish review" : "Next decision"
        : step.followUp && !decision?.result.clean ? "Try another example" : session.index === session.steps.length - 1 ? "Finish topic" : "Next decision"}</button>
      {:else}<button class="primary-action" disabled={!selected} onclick={check} type="button">Check answer</button>{/if}
    </div>
  {/snippet}
</TablePlaySurface>

<style>
  .score-position { font-size: 0.8rem; color: #f7faf3; }
  .score-position > div { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 8px; padding: 3px 0; }
  .score-position p { margin: 5px 0 0; }
  .comparison-position > div { grid-template-columns: 1.2fr repeat(3,minmax(0,1fr)); gap: 4px; }
  .bid-position { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 4px; color: #f7faf3; }
  .bid-position > div { display: grid; gap: 2px; padding: 5px; border: 1px solid #a9b7a34d; border-radius: 5px; }
  .bid-position span { font-size: 0.72rem; }
  .bid-position strong { font-size: 0.9rem; }
  .spades-choice-options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-top: auto; }
  :global(.app-shell.fixed-play-screen .table-play-surface.flow-play.compact-play.spades-choice-surface.table-hidden .table-play-panel .full-hand-cards) { margin-top: auto; }
  :global(.full-hand-cards) + .spades-choice-options { margin-top: 0; }
  :global(.app-shell.fixed-play-screen .table-play-surface.flow-play.compact-play.spades-choice-surface .action-row) { margin-top: 0; }
  button { min-width: 0; min-height: 44px; white-space: normal; }
  button[aria-pressed="true"] { background: #f5f1cf; color: #173728; }
</style>
