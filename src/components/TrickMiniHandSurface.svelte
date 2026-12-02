<script lang="ts">
  import CardChoiceHand from "./CardChoiceHand.svelte";
  import CardTable from "./CardTable.svelte";
  import ExerciseFeedback from "./ExerciseFeedback.svelte";
  import TablePlaySurface from "./TablePlaySurface.svelte";
  import type { ReviewedHandEvent } from "../domain/reviewedHand";
  import { untrack, type Snippet } from "svelte";
  import type { Card, Seat, TableCard } from "../domain/types";
  import type { LearningCharacterId } from "../presentation/learningCharacters";

  let { title, eyebrow, gameName, coach, total, number, reviewed, tableCards, winner, penaltyCards = [],
    playable, highlightLegal = false, handLabel = "Your mini-hand", surfaceClassName = "", tableView,
    message, correctionText, onBack, onRetry, onTransition, seatLabels, compareCards }: {
    title: string; eyebrow?: string; gameName: string; coach?: LearningCharacterId; total: number; number: number;
    reviewed: boolean; tableCards: TableCard[]; winner?: string; penaltyCards?: string[];
    playable: { cards: Card[]; legalCardIds: string[] }; highlightLegal?: boolean; handLabel?: string;
    surfaceClassName?: string; tableView?: Snippet<[TableCard[], boolean, string | undefined]>;
    seatLabels?: Partial<Record<Seat, string>>; compareCards?: (a: Card, b: Card) => number;
    message: string; correctionText: string; onBack: () => void; onRetry?: () => void;
    onTransition: (event: ReviewedHandEvent) => void;
  } = $props();
  let selected = $state("");
  let correction = $state("");
  let highlighted = $derived(highlightLegal && !reviewed && number === 1);
  const reserveTwoRows = untrack(() => playable.cards.length > 7);

  function confirm() {
    if (reviewed && number === total && onRetry) onRetry();
    else if (reviewed) onTransition({ type: "next-trick" });
    else if (selected) {
      if (!playable.legalCardIds.includes(selected)) { correction = correctionText; return; }
      onTransition({ type: "play-card", cardId: selected });
    }
    selected = "";
    correction = "";
  }
</script>

<TablePlaySurface flowLayout stableFeedback useCustomTable {title} {eyebrow} surfaceClassName={`trick-mini-surface ${reserveTwoRows ? "two-row-hand" : ""} ${surfaceClassName}`} ariaLabel={`${gameName} mini-hand`}
  statusLabel="Trick" statusValue={`${number} of ${total}`}
  {tableCards} tableAriaLabel={`${gameName} mini-hand table`} panelAriaLabel={`${gameName} mini-hand decision`} {onBack}>
  {#snippet table()}
    {#if tableView}{@render tableView(tableCards, !!reviewed, winner)}{:else}
      <CardTable ariaLabel={`${gameName} mini-hand table`} {tableCards} {seatLabels} winningCardId={winner} penaltyCardIds={penaltyCards} />
    {/if}
  {/snippet}
  {#snippet panel()}
    <ExerciseFeedback {coach} reserveSpace eyebrow={reviewed ? "Trick complete" : "Your turn"}
      title={reviewed ? "Read the trick" : "Choose your card"}
      result={correction ? "" : message}
      resultAriaLabel={reviewed ? "Trick explained" : undefined} error={correction} />
    <CardChoiceHand {compareCards} cards={playable.cards} readonly={!!reviewed} ariaLabel={handLabel}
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
