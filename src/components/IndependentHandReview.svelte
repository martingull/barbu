<script lang="ts" generics="Review">
  import type { Snippet } from "svelte";
  import type { GuidedHandRecommendation } from "../presentation/guidedLearning";
  import GuidedPracticeLink from "./GuidedPracticeLink.svelte";

  let { loadReview, recommendationFor, recap }: {
    loadReview: () => Review;
    recommendationFor: (review: Review) => GuidedHandRecommendation | undefined;
    recap: Snippet<[Review]>;
  } = $props();

  let opened = $state(false);
  // Wrap the snapshot so an empty or unavailable review is cached too.
  let loaded = $state.raw<{ review: Review } | null>(null);

  function toggle() {
    if (!opened && loaded === null) loaded = { review: loadReview() };
    opened = !opened;
  }
</script>

<button class="secondary-action" aria-expanded={opened} onclick={toggle} type="button">{opened ? "Hide decision review" : "Review your decisions"}</button>
{#if opened && loaded}
  {@const recommendation = recommendationFor(loaded.review)}
  {@render recap(loaded.review)}
  {#if recommendation}<GuidedPracticeLink {recommendation} />{/if}
{/if}
