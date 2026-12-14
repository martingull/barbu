<script lang="ts">
  import ChevronRight from "@lucide/svelte/icons/chevron-right";
  import type { Snippet } from "svelte";

  let { title, summary, detail, featured = false, illustrated = false, art, progress, onOpen }: {
    title: string; summary: string; detail?: string; featured?: boolean; illustrated?: boolean;
    art: Snippet; progress?: Snippet; onOpen: () => void;
  } = $props();
</script>

<button class="counting-menu-row" class:featured class:illustrated onclick={onOpen} type="button">
  <span class="counting-menu-art" aria-hidden="true">{@render art()}</span>
  <span class="counting-menu-copy">
    <strong>{title}</strong>
    <span class="counting-summary">{summary}</span>
    {#if detail}<span class="counting-detail">{detail}</span>{/if}
    {#if progress}{@render progress()}{/if}
  </span>
  <span class="counting-menu-arrow" aria-hidden="true"><ChevronRight size={16} /></span>
</button>

<style>
  .counting-menu-row {
    display: grid; grid-template-columns: 50px minmax(0, 1fr) 16px; gap: 10px; align-items: center;
    width: 100%; min-width: 0; min-height: 62px; padding: 8px 10px; text-align: left;
    color: #f7faf3; background: transparent; border: 1px solid transparent; cursor: pointer;
  }
  .counting-menu-row:not(.featured):not(.illustrated):not(:last-child) { border-bottom-color: #ffffff24; }
  .counting-menu-row:hover { background: #ffffff0b; }
  .counting-menu-row:focus-visible { border-radius: 6px; outline: 2px solid #f5f1cf; outline-offset: 2px; }
  .counting-menu-art { display: grid; place-items: center; min-width: 0; }
  .counting-menu-copy { display: grid; gap: 3px; min-width: 0; overflow-wrap: anywhere; }
  strong { font-size: .94rem; line-height: 1.25; }
  .counting-summary { font-size: .8rem; line-height: 1.35; color: #d0ddd2; }
  .counting-detail { color: #a8dbc4; font-size: .73rem; line-height: 1.3; font-weight: 700; }
  .counting-menu-arrow { display: grid; color: #b7cdbd; }
  .illustrated, .featured { border-radius: 8px; }
  .illustrated { min-height: 74px; border-color: #638371; background: #1e3c31; }
  .illustrated:not(:first-child) { margin-top: 6px; }
  .illustrated:hover { border-color: #a3b9a8; background: #25473a; }
  .featured { min-height: 94px; border-color: #789982; background: #23493a; }
  .featured:not(:first-child) { margin-top: 8px; }
  .featured:hover { border-color: #e9cc78; background: #2a503e; }
  .featured strong { font-size: 1rem; }
  .featured .counting-detail, .featured .counting-menu-arrow { color: #e9cc78; }
</style>
