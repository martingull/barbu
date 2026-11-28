<script lang="ts">
  import type { GuidedHandRecommendation } from "../presentation/guidedLearning";
  let { onReplay, onIndependentPlay, onBack, recommendation }: {
    onReplay: () => void; onIndependentPlay: () => void; onBack: () => void;
    recommendation?: GuidedHandRecommendation;
  } = $props();
</script>

{#if recommendation}
  <section class="guided-next" aria-label="Suggested next lesson">
    <h3>From this hand</h3>
    <p>{recommendation.summary}</p>
    <button class="secondary-action" onclick={recommendation.onOpen} type="button">{recommendation.label}</button>
  </section>
{/if}
<div class="action-row">
  <button class="secondary-action" onclick={onReplay} type="button">Replay</button>
  <button class="primary-action" onclick={onIndependentPlay} type="button">Play without guidance</button>
</div>
<button class="secondary-action" onclick={onBack} type="button">Back to Learn</button>

<style>
  .guided-next { display: grid; gap: 8px; padding-block: 12px; border-block: 1px solid #ffffff26; }
  h3 { font-size: 1rem; margin: 0; }
  p { font-size: 0.875rem; line-height: 1.4; margin: 0; }
</style>
