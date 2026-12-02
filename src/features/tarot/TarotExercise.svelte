<script lang="ts">
  import { untrack } from "svelte";
  import CardChoiceHand from "../../components/CardChoiceHand.svelte";
  import ExerciseFeedback from "../../components/ExerciseFeedback.svelte";
  import TablePlaySurface from "../../components/TablePlaySurface.svelte";
  import { createLearningSession, checkLearningAnswer, advanceLearningSession } from "../../domain/learningSession";
  import { tarotPlayOptions, tarotTrickWinner } from "../../domain/tarotRules";
  import type { TarotLessonStep } from "../../lessons/tarot/positions";
  import type { DrillResult } from "../../lessons/drillDecision";
  import type { DecisionReview } from "../../lessons/decisionReview";
  import { compassSeatLabels } from "../../presentation/cardDisplay";
  import { tarotCardArt, tarotCardLabel } from "../../presentation/tarotCardArt";
  import type { CustomExerciseContext } from "../featureServices";
  import TarotCardStrip from "./TarotCardStrip.svelte";

  let { context, decisions }: { context: CustomExerciseContext; decisions: readonly TarotLessonStep[] } = $props();
  let session = $state.raw(untrack(() => createLearningSession<TarotLessonStep, DrillResult, DecisionReview>(decisions)));
  let selected = $state("");
  const step = $derived(session.steps[session.index]);
  const legal = $derived(step.kind === "play" ? tarotPlayOptions(step.hand, step.trick).legalCardIds : []);
  const result = $derived(session.results[session.index]);
  const hand = $derived((step.kind === "play" ? step.hand : step.kind === "identify" ? step.cards : []).map(tarotCardArt));
  const played = $derived(step.kind === "play" && result?.clean ? step.hand.find(card => card.id === selected) : undefined);
  const trick = $derived(played && step.kind === "play" ? [...step.trick, { seat: "You" as const, card: played }]
    : step.kind === "identify" ? [] : step.trick ?? []);
  const tableCards = $derived(trick.map(({ seat, card }) => ({ seat, card: tarotCardArt(card) })));
  const winner = $derived(played && tarotTrickWinner(trick));
  const winnerText = $derived(winner ? winner.seat === "You" ? "You win the trick."
    : `${compassSeatLabels[winner.seat]} wins with ${tarotCardLabel(winner.card).toLowerCase()}.` : "");

  function select(id: string) {
    if (session.phase === "answer") selected = id;
  }

  function check() {
    if (!selected || session.phase !== "answer") return;
    const label = step.kind === "question" ? step.options.find(option => option === selected) : hand.find(card => card.id === selected)?.label;
    if (!label) return;
    const clean = step.kind === "play" ? legal.some(id => id === selected) : step.correct === selected;
    session = checkLearningAnswer(session, {
      contract: "French Tarot", cardLabel: label,
      outcome: clean ? "good" : step.kind === "play" ? "illegal" : "risky", clean,
      reason: step.kind === "play" ? "trump_selection" : step.reason
    }, { title: step.title, prompt: step.prompt, explanation: step.explanation, groups: [] });
  }

  function next() {
    session = advanceLearningSession(session);
    selected = "";
    if (session.phase === "complete") context.onComplete(session.results, session.reviews);
  }
</script>

<TablePlaySurface flowLayout stableFeedback showTable={tableCards.length > 0} title={step.title} ariaLabel="French Tarot exercise"
  statusLabel="Decision" statusValue={`${session.index + 1} of ${session.steps.length}`} onBack={context.onBack}
  {tableCards} seatLabels={compassSeatLabels} pendingBySeat={step.kind === "play" && !played ? { You: "Your turn" } : {}}
  tableAriaLabel="French Tarot trick" panelAriaLabel="French Tarot exercise choices" surfaceClassName="learning-play-surface tarot-exercise">
  {#snippet panel()}
    <ExerciseFeedback coach={context.coach} reserveSpace eyebrow="French Tarot" title={step.title}
      result={result ? winnerText : step.prompt} explanation={result ? step.explanation : ""}
      outcome={result ? result.clean ? "Good" : result.outcome === "illegal" ? "Illegal" : "Not quite" : ""} warning={!!result && !result.clean} />
    {#if step.kind === "question"}
      {#if step.cards}<TarotCardStrip cards={step.cards} label="Cards to count" />{/if}
      <div class="tarot-answers" role="group" aria-label="Answer choices">
        {#each step.options as option (option)}
          <button class="secondary-action" type="button" aria-pressed={selected === option} aria-disabled={!!result}
            onclick={() => select(option)}>{option}</button>
        {/each}
      </div>
    {:else}
      <CardChoiceHand cards={hand} ariaLabel={step.kind === "play" ? "Your Tarot hand" : "Card choices"} className="hand drill-hand"
        cardClassName="card hand-card" onSelect={card => select(card.id)} isPressed={card => selected === card.id}
        getCardClasses={card => ({
          selected: selected === card.id,
          legal: !result || (step.kind === "play" ? legal.some(id => id === card.id) : step.correct === card.id),
          illegal: !!result && step.kind === "play" && !legal.some(id => id === card.id)
        })} />
    {/if}
    <div class="action-row">
      <button class="secondary-action" type="button" onclick={context.onBack}>Table</button>
      {#if result}
        <button class="primary-action" type="button" onclick={next}>
          {step.followUp && !result.clean ? "Try another example" : session.index === session.steps.length - 1 ? "Finish topic" : "Next decision"}
        </button>
      {:else}
        <button class="primary-action" type="button" disabled={!selected} onclick={check}>Check answer</button>
      {/if}
    </div>
  {/snippet}
</TablePlaySurface>

<style>
  .tarot-answers { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
  .tarot-answers > button { min-height: 44px; padding: 6px; font-size: 0.8rem; line-height: 1.25; overflow-wrap: anywhere; }
  .tarot-answers > button[aria-pressed="true"] { background: #f5f1cf; color: #123427; }
</style>
