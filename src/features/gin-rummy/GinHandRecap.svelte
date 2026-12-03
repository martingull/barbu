<script lang="ts">
  import { ginGuidedRecap, type GinGuidedMoment } from "../../domain/ginRummyLearning";
  import { ginRecapReview, ginReviewLabels } from "./ginGuidance";
  import type { GinResult } from "../../domain/ginRummySession";
  let { moments, result, opponent = "Barbu" }: { moments: GinGuidedMoment[]; result: GinResult; opponent?: string } = $props();
</script>

<section aria-label="Your hand in review">
  <h2>Your hand in review</h2>
  {#each ginGuidedRecap(moments) as { moment, decision, focus }}
    {@const review = ginRecapReview(moment, focus, decision === moments.length ? result : undefined, opponent)}
    <div class="moment"><span class="focus">{ginReviewLabels[focus]}</span><h3>Decision {decision}: {review.title}</h3><p>{review.explanation}</p></div>
  {:else}
    <p>No player decisions were recorded for this hand.</p>
  {/each}
</section>

<style>
  h2 { font-size: 1rem; margin: 0 0 8px; }
  h3, p { font-size: 0.8rem; line-height: 1.4; margin: 4px 0; }
  .moment { padding: 8px 0; border-top: 1px solid #ffffff26; }
  .focus { font-size: 0.75rem; font-weight: 700; color: #ead490; }
</style>
