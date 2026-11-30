<script lang="ts">
  import CardChoiceHand from "./CardChoiceHand.svelte";
  import CardTable from "./CardTable.svelte";
  import ExerciseFeedback from "./ExerciseFeedback.svelte";
  import TablePlaySurface from "./TablePlaySurface.svelte";
  import type { ReviewedHand, ReviewedHandEvent } from "../domain/reviewedHand";
  import type { Snippet } from "svelte";
  import type { Card, CompletedHandTrick, FullHandState, TableCard } from "../domain/types";
  import type { LearningCharacterId } from "../presentation/learningCharacters";

  let { session, title, eyebrow, gameName, coach, total, priorTricks = 0, highlightLegal = false, isPenalty,
    prompt, correctionFor, explain, onRetry, onBack, onTransition, tableView, surfaceClassName = "", activeHand, handLabel = "Your mini-hand" }: {
    session: ReviewedHand; title: string; eyebrow?: string; gameName: string; coach: LearningCharacterId; total: number;
    priorTricks?: number; highlightLegal?: boolean; isPenalty?: (card: Card) => boolean;
    prompt: (hand: FullHandState, number: number) => string;
    correctionFor?: (hand: FullHandState) => string;
    onRetry?: () => void;
    tableView?: Snippet<[TableCard[], boolean, string | undefined]>;
    surfaceClassName?: string; activeHand?: { cards: Card[]; legalCardIds: string[] }; handLabel?: string;
    explain: (trick: CompletedHandTrick, number: number) => string;
    onBack: () => void; onTransition: (event: ReviewedHandEvent) => void;
  } = $props();
  let selected = $state("");
  let correction = $state("");
  let hand = $derived(session.fullHand);
  let playable = $derived(activeHand ?? { cards: hand.playerHand, legalCardIds: hand.legalCardIds });
  let reviewed = $derived(session.fullHandReviewTrickCount);
  let trick = $derived(hand.completedTricks[reviewed - 1]);
  let number = $derived((reviewed || hand.trickNumber) - priorTricks);
  let tableCards = $derived(trick?.cards ?? hand.currentTrick);
  let winner = $derived(trick?.cards.find(play => play.seat === trick.winner)?.card.id);
  let penaltyCards = $derived(trick && isPenalty ? trick.cards.filter(play => isPenalty?.(play.card)).map(play => play.card.id) : []);
  let highlighted = $derived(highlightLegal && !reviewed && number === 1);

  function confirm() {
    if (reviewed && number === total && onRetry) onRetry();
    else if (reviewed) onTransition({ type: "next-trick" });
    else if (selected) {
      if (!playable.legalCardIds.includes(selected)) { correction = correctionFor?.(hand) ?? hand.prompt; return; }
      onTransition({ type: "play-card", cardId: selected });
    }
    selected = "";
    correction = "";
  }
</script>

<TablePlaySurface flowLayout stableFeedback useCustomTable {title} {eyebrow} surfaceClassName={`trick-mini-surface ${surfaceClassName}`} ariaLabel={`${gameName} mini-hand`}
  statusLabel="Trick" statusValue={`${number} of ${total}`}
  {tableCards} tableAriaLabel={`${gameName} mini-hand table`} panelAriaLabel={`${gameName} mini-hand decision`} {onBack}>
  {#snippet table()}
    {#if tableView}{@render tableView(tableCards, !!reviewed, winner)}{:else}
      <CardTable ariaLabel={`${gameName} mini-hand table`} {tableCards} winningCardId={winner} penaltyCardIds={penaltyCards} />
    {/if}
  {/snippet}
  {#snippet panel()}
    <ExerciseFeedback {coach} reserveSpace eyebrow={reviewed ? "Trick complete" : "Your turn"}
      title={reviewed ? "Read the trick" : "Choose your card"}
      result={trick ? explain(trick, number) : correction ? "" : prompt(hand, number)}
      resultAriaLabel={reviewed ? "Trick explained" : undefined} error={correction} />
    <CardChoiceHand cards={playable.cards} readonly={!!reviewed} ariaLabel={handLabel}
      className="hand full-hand-cards" cardClassName="card hand-card full-hand-card"
      getCardClasses={card => ({ heart: card.suit === "H", legal: highlighted && playable.legalCardIds.includes(card.id),
        illegal: highlighted && !playable.legalCardIds.includes(card.id), selected: selected === card.id })}
      isPressed={card => selected === card.id} onSelect={card => { selected = card.id; correction = ""; }} />
    <div class="action-row">
      <button class="secondary-action" onclick={onBack} type="button">Table</button>
      <button class="primary-action" disabled={!reviewed && !selected} onclick={confirm} type="button">
        {reviewed && number === total ? (onRetry ? "Retry mini-hand" : "Finish mini-hand") : reviewed ? "Next trick" : "Play card"}
      </button>
    </div>
  {/snippet}
</TablePlaySurface>

<style>
  :global(.table-play-topbar.compact-play:has(+ .trick-mini-surface) .eyebrow) {
    display: block; margin: 0 0 2px; font-size: 0.625rem; line-height: 1.1;
  }
</style>
