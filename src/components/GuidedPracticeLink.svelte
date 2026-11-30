<script lang="ts">
  import type { GuidedHandRecommendation } from "../presentation/guidedLearning";
  let { recommendation, inLearn = false, primary = false }: { recommendation: GuidedHandRecommendation; inLearn?: boolean; primary?: boolean } = $props();
</script>

<section class="guided-next" class:in-learn={inLearn} aria-label={inLearn ? "From your guided hand" : "Suggested next lesson"}>
  <h3>{inLearn ? "From your guided hand" : "From this hand"}</h3>
  <p>{recommendation.summary}</p>
  <button class={primary ? "primary-action" : "secondary-action"} onclick={recommendation.onOpen} type="button">{recommendation.label}</button>
</section>

<style>
  .guided-next { display: grid; gap: 8px; min-width: 0; padding-block: 12px; border-block: 1px solid #ffffff26; color: #f7faf3; }
  .in-learn { border-bottom: 0; }
  h3 { font-size: 1rem; margin: 0; }
  p { font-size: 0.875rem; line-height: 1.4; margin: 0; color: #c8d8ca; }
  button { min-height: 44px; white-space: normal; }
</style>
