<script lang="ts">
  import type { Snippet } from "svelte";
  import CardTable from "./CardTable.svelte";
  import { fitBridgeCardSize } from "../presentation/tableLayout";
  import type { Seat } from "../domain/types";
  import type { DisplayTableCard } from "../presentation/cardArt";

  type TablePlayMode = "play" | "result";

  type Props = {
    ariaLabel: string;
    backLabel?: string;
    eyebrow?: string;
    mode?: TablePlayMode;
    flowLayout?: boolean;
    stableFeedback?: boolean;
    onBack: () => void;
    onSurfaceClick?: () => void;
    panel: Snippet;
    panelAriaLabel: string;
    pendingBySeat?: Partial<Record<Seat, string>>;
    seatLabels?: Partial<Record<Seat, string>>;
    statusLabel: string;
    statusValue: string;
    showTable?: boolean;
    summary?: Snippet;
    surfaceClassName?: string;
    table?: Snippet;
    tableAriaLabel: string;
    tableCards: DisplayTableCard[];
    animateCards?: boolean;
    winningCardId?: string;
    tableVariant?: "default" | "bridge";
    title: string;
    track?: Snippet;
    aboveTable?: Snippet;
    useCustomTable?: boolean;
  };

  let {
    ariaLabel,
    backLabel = "Table",
    eyebrow = "",
    mode = "play",
    flowLayout = false,
    stableFeedback = false,
    onBack,
    onSurfaceClick,
    panel,
    panelAriaLabel,
    pendingBySeat = {},
    seatLabels = {},
    statusLabel,
    statusValue,
    showTable = true,
    summary,
    surfaceClassName = "",
    table,
    tableAriaLabel,
    tableCards,
    animateCards = false,
    winningCardId,
    tableVariant = "default",
    title,
    track,
    aboveTable,
    useCustomTable = false
  }: Props = $props();

  function handleSurfaceKeydown(event: KeyboardEvent) {
    if (!onSurfaceClick || (event.key !== "Enter" && event.key !== " ")) {
      return;
    }

    event.preventDefault();
    onSurfaceClick();
  }
</script>

<header
  class:compact-play={mode === "play"}
  class:compact-result={mode === "result"}
  class:table-hidden={!showTable}
  class="topbar table-play-topbar"
  aria-label={title}
>
  <button class="back-button" onclick={onBack} type="button">{backLabel}</button>
  <div>
    {#if eyebrow}
      <p class="eyebrow">{eyebrow}</p>
    {/if}
    <h1>{title}</h1>
  </div>
  <div class="contract-status">
    <span>{statusLabel}</span>
    <strong>{statusValue}</strong>
  </div>
</header>

<section
  class:compact-play={mode === "play"}
  class:compact-result={mode === "result"}
  class:table-hidden={!showTable}
  class:flow-play={flowLayout && mode === "play"}
  class:stable-feedback={stableFeedback && flowLayout && mode === "play"}
  class={`table-play-surface ${surfaceClassName}`.trim()}
  use:fitBridgeCardSize={flowLayout && mode === "play" && tableVariant === "bridge"}
  aria-label={ariaLabel}
>
  {#if summary}
    {@render summary()}
  {/if}

  {#if track}
    {@render track()}
  {/if}

  {#if aboveTable}
    {@render aboveTable()}
  {/if}

  {#if showTable}
    {#snippet board()}
      {#if useCustomTable && table}
        {@render table()}
      {:else if onSurfaceClick || animateCards}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (The wrapper is focusable only while it is a button.) -->
        <div
          class="table-tap-target"
          class:passive={!onSurfaceClick}
          onclick={() => onSurfaceClick?.()}
          onkeydown={handleSurfaceKeydown}
          role={onSurfaceClick ? "button" : "presentation"}
          tabindex={onSurfaceClick ? 0 : undefined}
          aria-label={onSurfaceClick ? "Continue to next trick" : undefined}
        >
          <CardTable ariaLabel={tableAriaLabel} {pendingBySeat} {tableCards} {seatLabels} {animateCards} {winningCardId} />
        </div>
      {:else}
        <CardTable ariaLabel={tableAriaLabel} {pendingBySeat} {tableCards} {seatLabels} {winningCardId} />
      {/if}
    {/snippet}

    {#if flowLayout && mode === "play"}
      <div class="play-board-region">{@render board()}</div>
    {:else}
      {@render board()}
    {/if}
  {/if}

  <section class="lesson-panel table-play-panel" aria-label={panelAriaLabel}>
    {@render panel()}
  </section>
</section>

<style>
  .table-tap-target.passive { cursor: default; }
</style>
