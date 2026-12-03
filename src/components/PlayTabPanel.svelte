<script lang="ts">
  import type { GameTableDefinition } from "../games/tableFactory";
  import type { Snippet } from "svelte";
  import { formatCardText } from "../presentation/cardDisplay";

  type Props = {
    table: GameTableDefinition;
    mode?: "play" | "guided";
    className?: string;
    actionAriaLabel: string;
    groupAriaLabel: string;
    groupEyebrow: string;
    primaryLabel: string;
    onPrimary: () => void;
    resumeLabel?: string;
    resumeNote?: string;
    onResume?: () => void;
    supportingCopy?: string;
    footerNote?: string;
    primaryDisabled?: boolean;
    primaryWarning?: string;
    children?: Snippet;
    afterActions?: Snippet;
  };

  let {
    table,
    mode = "play",
    className = "play-panel",
    actionAriaLabel,
    groupAriaLabel,
    groupEyebrow,
    primaryLabel,
    onPrimary,
    resumeLabel,
    resumeNote,
    onResume,
    supportingCopy,
    footerNote,
    primaryDisabled = false,
    primaryWarning = "",
    children,
    afterActions
  }: Props = $props();

  let hasResume = $derived(Boolean(resumeLabel && onResume));
  let tab = $derived(table.tabs[mode]);
</script>

<div aria-label={tab.label} class={`barbu-tab-panel ${className}`} id={tab.panelId} role="tabpanel">
  <div class="barbu-mode-copy">
    <p class="eyebrow">{tab.intro.eyebrow}</p>
    <h2>{tab.intro.title}</h2>
    <p class="mode-summary">{formatCardText(supportingCopy ?? tab.intro.summary)}</p>
    {#if tab.intro.firstDecision}<p class="mode-first-decision">{formatCardText(tab.intro.firstDecision)}</p>{/if}
  </div>

  <div class="table-action-groups" aria-label={actionAriaLabel}>
    <section class="table-action-group" aria-label={groupAriaLabel}>
      {#if groupEyebrow}<p class="eyebrow">{groupEyebrow}</p>{/if}
      {#if children}
        {@render children()}
      {/if}
      {#if hasResume}
        <button class="drill-action" onclick={() => onResume?.()} type="button">{resumeLabel}</button>
        {#if resumeNote}
          <small class="saved-run-note">{formatCardText(resumeNote)}</small>
        {/if}
      {/if}
      {#if primaryWarning}
        <small class="play-action-warning" role="status">{formatCardText(primaryWarning)}</small>
      {/if}
      <button
        class:resume-secondary={hasResume}
        class="drill-action"
        onclick={onPrimary}
        disabled={primaryDisabled}
        type="button"
      >
        {primaryLabel}
      </button>
      {#if footerNote}
        <small class="saved-run-note">{formatCardText(footerNote)}</small>
      {/if}
    </section>

  </div>
  {#if afterActions}{@render afterActions()}{/if}
</div>
