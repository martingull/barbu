<script lang="ts">
  import CardChoiceHand from "../../components/CardChoiceHand.svelte";
  import CardMiniHandSurface from "../../components/CardMiniHandSurface.svelte";
  import { advanceCribbageOpponent, cribbageCards, cribbageLegalCards, cribbageValue } from "../../domain/cribbage";
  import { createCribbagePegMiniHand, playMiniPeg } from "../../domain/cribbageMiniHand";
  import { cribbagePegMiniHand } from "../../games/cribbage";
  import { compareCribbageCardsForDisplay } from "../../presentation/cardOrdering";
  import type { CustomExerciseContext } from "../featureServices";

  let { context }: { context: CustomExerciseContext } = $props();
  let session = $state.raw(createCribbagePegMiniHand()), review = $state.raw<ReturnType<typeof playMiniPeg> | null>(null);
  let selected = $state(""), error = $state("");
  let goal = $derived(review?.goal ?? (session.game.pegged.some(p => p.seat === session.player) ? 31 : 15));
  let legal = $derived(cribbageLegalCards(session));
  let shown = $derived(review?.next ?? session);
  let message = $derived(review
    ? `${review.before} + ${cribbageValue(review.run.at(-1)!)} = ${review.score.total}. ${review.score.points} pegging points.${review.met ? (goal === 31 ? " At 31 the count resets to zero." : " The count stays at 15 for Barbu's reply.") : ` Try making exactly ${goal}.`}`
    : goal === 15 ? "Barbu led a ten. Which card takes the count to 15 for two points?" : "Barbu added nine. Which card reaches 31 without going over?");
  function act() {
    if (review) {
      if (!review.met) session = createCribbagePegMiniHand();
      else if (goal === 31) { context.onComplete(); return; }
      else session = advanceCribbageOpponent(review.next);
      review = null;
    } else {
      if (!legal.includes(selected)) { error = "That card would take the count above 31."; return; }
      review = playMiniPeg(session, selected);
    }
    selected = ""; error = "";
  }
</script>
<CardMiniHandSurface title={cribbagePegMiniHand.title} gameName="Cribbage" stage={goal === 15 ? "1 of 2" : "2 of 2"}
  boardLabel={review?.score.total === 31 ? "Completed count" : "Pegging sequence"} cards={cribbageCards(review?.run ?? session.game.run.map(p => p.card))}
  facts={[["Running count", String(shown.game.count)], ["Your score", String(shown.game.scores[session.player])]]}
  prompt={review ? "Count and score" : `Make ${goal}`} {message} {error} coach={context.coach}
  actionLabel={!review ? "Play card" : !review.met ? "Retry mini-hand" : goal === 31 ? "Finish mini-hand" : "Next play"}
  disabled={!review && !selected} onAction={act} onBack={context.onBack}>
  {#snippet hand()}
    <CardChoiceHand cards={cribbageCards(shown.game.hands[session.player])} readonly={!!review} ariaLabel="Your pegging hand"
      compareCards={compareCribbageCardsForDisplay} className="hand full-hand-cards" cardClassName="card hand-card full-hand-card"
      isPressed={c => selected === c.id} onSelect={c => { selected = c.id; error = ""; }}
      getCardClasses={c => ({ selected: selected === c.id, illegal: !review && !legal.includes(c.id) })} />
  {/snippet}
</CardMiniHandSurface>
