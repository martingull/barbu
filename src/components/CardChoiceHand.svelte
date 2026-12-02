<script lang="ts" generics="T extends DisplayCard">
  import CardFace from "./CardFace.svelte";
  import { sortCardsForDisplay, type CardDisplayComparator } from "../presentation/cardOrdering";
  import type { Card } from "../domain/types";
  import type { DisplayCard } from "../presentation/cardArt";

  type CardClassFlags = Record<string, boolean | undefined>;

  type Props = {
    cards: T[];
    ariaLabel: string;
    className?: string;
    cardClassName?: string;
    getCardClasses?: (card: T) => CardClassFlags;
    isPressed?: (card: T) => boolean;
    onSelect: (card: T) => void;
    onFocus?: (card: T) => void;
    cardLabel?: (card: T) => string;
    readonly?: boolean;
    compareCards?: CardDisplayComparator;
  };

  let {
    cards,
    ariaLabel,
    className = "hand",
    cardClassName = "card hand-card",
    getCardClasses = () => ({}),
    isPressed = () => false,
    onSelect,
    onFocus,
    readonly = false,
    compareCards,
    cardLabel = card => "imageSrc" in card ? card.label : `${card.rank} ${card.suit}`
  }: Props = $props();

  const displayCards = $derived.by(() => {
    const standard = cards.filter((card): card is T & Card => !("imageSrc" in card));
    return standard.length === cards.length ? sortCardsForDisplay(standard, compareCards) : cards;
  });

  function buttonClass(card: T) {
    const flags = getCardClasses(card);
    const dynamicClasses = Object.entries(flags)
      .filter(([, enabled]) => enabled)
      .map(([name]) => name);

    return [cardClassName, ...dynamicClasses].join(" ");
  }
</script>

<div class={className} class:has-selection={cards.some(isPressed)} aria-label={ariaLabel}>
  {#each displayCards as card}
    {#if readonly}
      <div class={buttonClass(card)}><CardFace {card} /></div>
    {:else}
    <button
      aria-label={cardLabel(card)}
      aria-pressed={isPressed(card)}
      class={buttonClass(card)}
      onclick={() => onSelect(card)}
      onfocus={() => onFocus?.(card)}
      type="button"
    >
      <CardFace {card} decorative />
    </button>
    {/if}
  {/each}
</div>
