<script lang="ts">
  import { canastaGuidedRecap, type CanastaGuidedMoment } from "../../domain/canastaLearning";
  import { canastaGuidedReview } from "./canastaGuidance";
  let { moments }: { moments: CanastaGuidedMoment[] } = $props();
</script>

<section class="guided-recap" aria-label="Your Canasta decisions">
  <h2>Your decisions</h2>
  {#each canastaGuidedRecap(moments) as { moment, decision }}
    {@const item = canastaGuidedReview(moment)}
    <article><h3>Decision {decision}: {item.title}</h3><p>{item.explanation}</p><p>{item.facts}</p></article>
  {:else}
    <p>The hand ended before your next decision. Review the score and prepare for another deal.</p>
  {/each}
</section>

<style>
  h2 { font-size: 1rem; }
  h3 { font-size: 0.85rem; }
  p { font-size: 0.8rem; line-height: 1.4; }
  article { border-top: 1px solid #ffffff30; padding: 4px 0; }
</style>
