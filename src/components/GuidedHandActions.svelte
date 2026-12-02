<script lang="ts">
  import { getContext } from "svelte";
  import { nextGuidedHandContext } from "./GuidedHandRun.svelte";
  import GuidedPracticeLink from "./GuidedPracticeLink.svelte";
  import type { GuidedHandRecommendation } from "../presentation/guidedLearning";
  let { onReplay, onIndependentPlay, onBack, recommendation }: {
    onReplay: () => void; onIndependentPlay: () => void; onBack: () => void;
    recommendation?: GuidedHandRecommendation;
  } = $props();
  const nextGuidedHand = getContext<(() => void) | undefined>(nextGuidedHandContext);
</script>

{#if recommendation}
  <GuidedPracticeLink {recommendation} />
{/if}
<div class="action-row">
  <button class="secondary-action" onclick={onReplay} type="button">Replay</button>
  {#if nextGuidedHand}
    <button class="primary-action" onclick={nextGuidedHand} type="button">Next guided hand</button>
  {:else}
    <button class="primary-action" onclick={onIndependentPlay} type="button">Play without guidance</button>
  {/if}
</div>
{#if nextGuidedHand}
  <button class="secondary-action" onclick={onIndependentPlay} type="button">Play without guidance</button>
{/if}
<button class="secondary-action" onclick={onBack} type="button">Back to table</button>
