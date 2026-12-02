<script lang="ts">
  import CardFace from "../../components/CardFace.svelte";
  import type { TarotCard } from "../../domain/tarotDeck";
  import { tarotCardArt } from "../../presentation/tarotCardArt";
  let { cards, label }: { cards: TarotCard[]; label: string } = $props();
</script>

<div class="tarot-card-strip" role="group" aria-label={label}>
  {#each cards as card (card.id)}
    <div><CardFace card={tarotCardArt(card)} /></div>
  {/each}
</div>

<style>
  :global(.learning-copy-surface .play-board-region:has(> .tarot-card-strip)) {
    flex: none;
    min-height: 0;
    container-type: normal;
  }
  .tarot-card-strip { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 4px 0; }
  .tarot-card-strip > div { width: min(70px, 19dvh); max-width: 22%; aspect-ratio: 500 / 726; }
</style>
