<script lang="ts">
  import Trophy from "@lucide/svelte/icons/trophy";
  let { title, detail, note, ariaLabel = "New milestone" }: { title: string; detail: string; note?: string; ariaLabel?: string } = $props();
</script>

<section class="match-milestone" aria-label={ariaLabel} aria-live="polite">
  <Trophy size={24} strokeWidth={1.7} aria-hidden="true" />
  <div><strong>{title}</strong><p>{detail}</p>{#if note}<p class="milestone-note">{note}</p>{/if}</div>
</section>

<style>
  .match-milestone { display: flex; align-items: center; gap: 10px; padding: 10px; border: 1px solid #e7c76680; border-radius: 6px; background: #e7c76612; color: #e7c766; min-width: 0; }
  .match-milestone :global(svg) { flex: none; }
  .match-milestone > div { min-width: 0; }
  strong { font-size: .95rem; }
  p { margin: 3px 0 0; font-size: .8rem; line-height: 1.3; color: #f5f1cf; }
  .milestone-note { color: #e7c766; font-weight: 700; }
  @media (prefers-reduced-motion: no-preference) {
    .match-milestone { animation: milestone-appear 350ms ease-out; }
    @keyframes milestone-appear { from { border-color: #e7c766; background: #e7c76625; } to { border-color: #e7c76680; background: #e7c76612; } }
  }
</style>
