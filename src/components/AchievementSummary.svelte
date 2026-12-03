<script lang="ts">
  import MatchStars from "./MatchStars.svelte";
  import Check from "@lucide/svelte/icons/check";
  import Circle from "@lucide/svelte/icons/circle";
  import Award from "@lucide/svelte/icons/award";

  let { title, score, difficulty, stars, goals, highlights = [] }: {
    title: string;
    score: string;
    difficulty?: string;
    stars: number;
    goals: readonly { label: string; detail: string; earned: boolean }[];
    highlights?: readonly { label: string; detail: string; description?: string }[];
  } = $props();
</script>

<section class="achievement-summary-panel" aria-label={title}>
  <h2>{title}</h2>
  <div class="achievement-summary">
    <div class="rating">
      <MatchStars {stars} max={goals.length} size={32} />
      <strong>{stars} / {goals.length} stars</strong>
    </div>
    <div class="official-score"><span>Your score{difficulty ? ` · ${difficulty}` : ""}</span><strong>{score}</strong></div>
  </div>
  <ul class="achievement-list" aria-label="Star goals">
    {#each goals as goal}
      <li class:earned={goal.earned}>
        {#if goal.earned}<Check size={17} aria-hidden="true" />{:else}<Circle size={14} aria-hidden="true" />{/if}
        <span>{goal.label}<small class="sr-only">{goal.earned ? ": earned" : ": not earned"}</small></span>
        <strong>{goal.detail}</strong>
      </li>
    {/each}
  </ul>
  {#if highlights.length}
    <h3>Highlights</h3>
    <ul class="achievement-list" aria-label="Earned highlights">
      {#each highlights as highlight}
        <li class="earned"><Award size={17} aria-hidden="true" /><span>{highlight.label}{#if highlight.description}<small class="highlight-description">{highlight.description}</small>{/if}</span><strong>{highlight.detail}</strong></li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .achievement-summary-panel { min-width: 0; display: grid; gap: 10px; padding: 6px 0 12px; border-bottom: 1px solid #f5f1cf30; }
  h2 { margin: 0; color: #f5f1cf; font-size: 1rem; }
  h3 { margin: 0; color: #e7c766; font-size: .8rem; }
  .achievement-summary { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .rating, .official-score { display: grid; gap: 4px; }
  .rating > strong { color: #e7c766; font-size: .82rem; }
  .official-score { text-align: right; }
  .official-score > span { color: #b6c7b9; font-size: .7rem; font-weight: 700; }
  .official-score > strong { color: #f5f1cf; font-size: 1.25rem; }
  .achievement-list { display: grid; gap: 0; margin: 0; padding: 0; list-style: none; }
  li { display: grid; grid-template-columns: 18px minmax(0, 1fr) auto; align-items: center; gap: 7px; padding: 7px 0; border-top: 1px solid #f5f1cf18; color: #b6c7b9; font-size: .82rem; }
  li.earned { color: #f5f1cf; }
  li.earned :global(svg) { color: #e7c766; }
  li > strong { text-align: right; font-size: .75rem; }
  .highlight-description { display: block; color: #b6c7b9; font-size: .69rem; line-height: 1.25; margin-top: 2px; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
