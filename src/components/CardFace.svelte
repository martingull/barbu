<script lang="ts">
  import { formatCardLabel } from "../presentation/cardDisplay";
  import { cardImagePath, type DisplayCard } from "../presentation/cardArt";

  type Props = {
    card: DisplayCard;
    decorative?: boolean;
  };

  let { card, decorative = false }: Props = $props();

  const imagePath = $derived("imageSrc" in card ? card.imageSrc : cardImagePath(card));
  const label = $derived("imageSrc" in card ? card.label : formatCardLabel(card));
</script>

<img
  alt={decorative ? "" : label}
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
