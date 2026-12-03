<script lang="ts">
  let { opponent, entries, unit = "match" }: { opponent: string; entries: readonly { label: string; value: string | number }[]; unit?: "match" | "board" } = $props();
</script>

<section class="match-records" aria-label="Personal records">
  <div class="record-heading"><h2>Personal records</h2><span>{opponent}</span></div>
  {#if entries.length}
    <dl>
      {#each entries as entry}
        <div><dt>{entry.label}</dt><dd>{entry.value}</dd></div>
      {/each}
    </dl>
  {:else}
    <p>No completed {unit === "board" ? "boards" : "matches"} yet.</p>
  {/if}
</section>

<style>
  .match-records { display: grid; gap: 8px; min-width: 0; padding: 12px 0 0; border-top: 1px solid #f5f1cf30; }
  .record-heading { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 4px 10px; }
  h2 { margin: 0; font-size: 1rem; color: #f5f1cf; }
  .record-heading span { font-size: .8rem; font-weight: 700; color: #e7c766; }
  p { margin: 0; font-size: .8rem; color: #cedaca; }
  dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 12px; margin: 0; }
  dl > div { display: grid; align-content: start; gap: 3px; padding: 8px 0; border-bottom: 1px solid #f5f1cf18; min-width: 0; }
  dt { color: #cedaca; font-size: .72rem; }
  dd { margin: 0; color: #f5f1cf; font-size: 1.05rem; font-weight: 800; }
</style>
