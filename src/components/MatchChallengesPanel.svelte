<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import Circle from "@lucide/svelte/icons/circle";
  let { items, completed, total, unit = "match" }: {
    unit?: "match" | "board";
    items: readonly { id: string; title: string; detail?: string; complete: boolean }[];
    completed: number; total: number;
  } = $props();
</script>

<section class="match-challenges" aria-label="Challenges">
  <div class="challenge-heading">
    <h2>Challenges</h2>
    <span aria-label={`${completed} of ${total} challenges complete`}>{completed}/{total}</span>
  </div>
  <p class="challenge-note">{unit === "board" ? "Recorded on the first completed play of each board." : "Recorded when the match ends."}</p>
  <ul>
    {#each items as item (item.id)}
      <li class:complete={item.complete} data-complete={item.complete}>
        {#if item.complete}<Check size={17} aria-hidden="true" />{:else}<Circle size={15} aria-hidden="true" />{/if}
        <div>
          <strong>{item.title}</strong><span class="sr-only">{item.complete ? ": completed" : ": not completed"}</span>
          {#if item.detail}<p>{item.detail}</p>{/if}
        </div>
      </li>
    {/each}
  </ul>
</section>

<style>
  .match-challenges { display: grid; gap: 5px; min-width: 0; padding: 12px 0 0; border-top: 1px solid #f5f1cf30; }
  .challenge-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
  h2 { margin: 0; color: #f5f1cf; font-size: 1rem; }
  .challenge-heading span { font-size: .8rem; font-weight: 800; color: #e7c766; }
  .challenge-note, li p { margin: 0; color: #cedaca; font-size: .75rem; line-height: 1.35; }
  ul { margin: 0; padding: 0; list-style: none; }
  li { display: grid; grid-template-columns: 18px minmax(0, 1fr); gap: 8px; align-items: start; padding: 8px 0; border-bottom: 1px solid #f5f1cf18; color: #92a498; }
  li.complete { color: #e7c766; }
  li :global(svg) { margin-top: 1px; }
  strong { color: #f5f1cf; font-size: .85rem; line-height: 1.3; }
  li p { margin-top: 3px; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
