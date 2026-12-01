<script lang="ts">
  import GuidedPracticeLink from "./GuidedPracticeLink.svelte";
  import type { GuidedHandRecommendation } from "../presentation/guidedLearning";
  let { onReplay, onIndependentPlay, onBack, recommendation }: {
    onReplay: () => void; onIndependentPlay: () => void; onBack: () => void;
    recommendation?: GuidedHandRecommendation;
  } = $props();
</script>

{#if recommendation}
  <GuidedPracticeLink {recommendation} />
{/if}
<div class="action-row">
  <button class="secondary-action" onclick={onReplay} type="button">Replay</button>
  <button class="primary-action" onclick={onIndependentPlay} type="button">Play without guidance</button>
</div>
<button class="secondary-action" onclick={onBack} type="button">Back to table</button>
