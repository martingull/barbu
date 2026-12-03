<script lang="ts">
  import Star from "@lucide/svelte/icons/star";
  let { stars, max = 3, size = 16, label }: {
    stars: number; max?: number; size?: number; label?: string;
  } = $props();
</script>

<span class="match-stars" role="img" aria-label={label ?? `${stars} of ${max} stars`}>
  {#each Array(max) as _, index}
    <Star {size} fill={index < stars ? "#e7c766" : "none"} color={index < stars ? "#e7c766" : "#92a498"} strokeWidth={1.6} aria-hidden="true" />
  {/each}
</span>

<style>
  .match-stars { display: inline-flex; align-items: center; gap: 4px; flex: none; }
</style>
