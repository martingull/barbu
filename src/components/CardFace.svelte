<script lang="ts">
  import { formatCardLabel } from "../presentation/cardDisplay";
  import { cardImagePath } from "../presentation/cardArt";
  import type { Card } from "../domain/types";

  type Props = {
    card: Card;
    decorative?: boolean;
  };

  let { card, decorative = false }: Props = $props();

  const imagePath = $derived(cardImagePath(card));
</script>

<img
  alt={decorative ? "" : formatCardLabel(card)}
  aria-hidden={decorative}
  class="card-face"
  draggable="false"
  src={imagePath}
/>

<style>
  .card-face {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    pointer-events: none;
    user-select: none;
  }
</style>
