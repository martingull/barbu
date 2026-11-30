<script lang="ts">
  import { untrack } from "svelte";
  import CardChoiceHand from "../../components/CardChoiceHand.svelte";
  import CardTable from "../../components/CardTable.svelte";
  import ExerciseFeedback from "../../components/ExerciseFeedback.svelte";
  import TablePlaySurface from "../../components/TablePlaySurface.svelte";
  import { heartsPoints } from "../../domain/heartsRules";
  import { createHeartsMiniHand, heartsMiniHandComplete, heartsMiniHandLength, transitionHeartsMiniHand, type HeartsMiniHandId } from "../../domain/heartsMiniHand";
  import { heartsLearningTrick } from "../../domain/heartsLearning";
  import type { LearnPathStep } from "../../games/tableFactory";
  import { heartsMiniHandCorrection, heartsMiniHandPrompt, heartsMiniHandReview } from "../../lessons/hearts/miniHand";
  import type { CustomExerciseContext } from "../featureServices";

  let { context, entry }: { context: CustomExerciseContext; entry: LearnPathStep<HeartsMiniHandId> } = $props();
  let session = $state.raw(untrack(() => createHeartsMiniHand(entry.action)));
  let selected = $state("");
  let correction = $state("");
  let hand = $derived(session.fullHand);
  let reviewed = $derived(session.fullHandReviewTrickCount);
  let trick = $derived(hand.completedTricks[reviewed - 1]);
  let number = $derived((reviewed || hand.trickNumber) - session.priorTricks);
  let tableCards = $derived(trick?.cards ?? hand.currentTrick);
  let winner = $derived(trick ? heartsLearningTrick(trick)?.winner.card.id : undefined);
  let penaltyCards = $derived(trick ? trick.cards.filter(play => heartsPoints(play.card) > 0).map(play => play.card.id) : []);
  let highlighted = $derived(entry.action === "first-tricks" && !reviewed && number === 1);

  function confirm() {
    if (reviewed) {
      session = transitionHeartsMiniHand(session, { type: "next-trick" });
      if (heartsMiniHandComplete(session)) context.onComplete();
    } else if (selected) {
      if (!hand.legalCardIds.includes(selected)) { correction = heartsMiniHandCorrection(hand); return; }
      session = transitionHeartsMiniHand(session, { type: "play-card", cardId: selected });
    }
    selected = "";
    correction = "";
  }
</script>

<TablePlaySurface flowLayout stableFeedback useCustomTable title={entry.title} ariaLabel="Hearts mini-hand"
  statusLabel="Trick" statusValue={`${number} of ${heartsMiniHandLength}`}
  {tableCards} tableAriaLabel="Hearts mini-hand table" panelAriaLabel="Hearts mini-hand decision" onBack={context.onBack}>
  {#snippet table()}
    <CardTable ariaLabel="Hearts mini-hand table" {tableCards} winningCardId={winner} penaltyCardIds={penaltyCards} />
  {/snippet}
  {#snippet panel()}
    <ExerciseFeedback coach={context.coach} reserveSpace eyebrow={reviewed ? "Trick complete" : "Your turn"}
      title={reviewed ? "Read the trick" : "Choose your card"}
      result={trick ? heartsMiniHandReview(entry.action, trick, number) : heartsMiniHandPrompt(entry.action, hand, number)}
      resultAriaLabel={reviewed ? "Trick explained" : undefined} error={correction} />
    <CardChoiceHand cards={hand.playerHand} readonly={!!reviewed} ariaLabel="Your mini-hand"
      className="hand full-hand-cards" cardClassName="card hand-card full-hand-card"
      getCardClasses={card => ({ heart: card.suit === "H", legal: highlighted && hand.legalCardIds.includes(card.id),
        illegal: highlighted && !hand.legalCardIds.includes(card.id), selected: selected === card.id })}
      isPressed={card => selected === card.id} onSelect={card => { selected = card.id; correction = ""; }} />
    <div class="action-row">
      <button class="secondary-action" onclick={context.onBack} type="button">Table</button>
      <button class="primary-action" disabled={!reviewed && !selected} onclick={confirm} type="button">
        {reviewed && number === heartsMiniHandLength ? "Finish mini-hand" : reviewed ? "Next trick" : "Play card"}
      </button>
    </div>
  {/snippet}
</TablePlaySurface>
