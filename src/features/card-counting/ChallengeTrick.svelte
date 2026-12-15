<script lang="ts">
  import CardBack from "../../components/CardBack.svelte";
  import CardFace from "../../components/CardFace.svelte";
  import type { Seat, TableCard } from "../../domain/types";
  import { scoreSeatLabel } from "../../presentation/scorePresentation";

  let { heading, label, cards, hidden = false, winner, evidence = [] }: {
    heading: string; label: string; cards: TableCard[]; hidden?: boolean; winner?: Seat; evidence?: string[];
  } = $props();
  const seats: Seat[] = ["You", "Left", "Tutor", "Right"];
</script>

<section aria-label={label}>
  <h2>{heading}</h2>
  <div class="slots">
    {#each seats as seat}
      {@const card = cards.find(play => play.seat === seat)?.card}
      <figure>
        <div class:won={!hidden && seat === winner} class:clue-card={!hidden && card && evidence.includes(card.id)}>
          {#if hidden}<CardBack decorative />{:else if card}<CardFace {card} />{/if}
        </div>
        <figcaption>{scoreSeatLabel(seat)}{!hidden && seat === cards[0]?.seat ? " · led" : ""}</figcaption>
      </figure>
    {/each}
  </div>
</section>

<style>
  section { display: grid; gap: 6px; padding: 8px; background: #386652; border: 1px solid #7f9c86; border-radius: 6px; }
  h2 { margin: 0; line-height: 1.25; font-size: .85rem; }
  .slots { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; width: 100%; max-width: 400px; margin-inline: auto; }
  figure { display: grid; gap: 4px; justify-items: center; margin: 0; min-width: 0; }
  figure div { width: min(100%, 62px); aspect-ratio: 5/7; border-radius: 3px; }
  figure div:empty { border: 1px dashed #c2d7c780; }
  figure div:is(.won, .clue-card) { outline: 2px solid #e7c766; outline-offset: 1px; }
  .slots :global(.card-face) { width: 100%; height: auto; aspect-ratio: 5/7; }
  figcaption { font-size: .72rem; }
  @media (max-height: 640px) { figure div { max-width: 48px; } }
</style>
