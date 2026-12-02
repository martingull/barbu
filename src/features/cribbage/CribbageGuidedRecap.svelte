<script lang="ts">
  import CardFace from "../../components/CardFace.svelte";
  import CribbageScoreTable from "./CribbageScoreTable.svelte";
  import { cribbageCards, cribbageName, type CribbageSession, type CribbageReview } from "../../domain/cribbage";
  import type { CribbageGuidedMoment } from "../../domain/cribbageLearning";
  import { cribbageGuidedRecap } from "./cribbageGuidance";
  let { session, moments, counting }: { session: CribbageSession; moments: CribbageGuidedMoment[]; counting: CribbageReview | null } = $props();
</script>

<section aria-label="Your hand in review" class="cribbage-recap">
  <h3>Your hand in review</h3>
  {#each cribbageGuidedRecap({ moments }) as moment}
    <div class="recap-moment">
      <h4>{moment.title}</h4><p>{moment.result}</p>
      {#if moment.comparison}<p>{moment.comparison}</p>{/if}
      <details><summary>See the cards</summary><p>{moment.explanation}</p>
        <div class="recap-cards">{#each moment.cards as card}<div><CardFace {card} /></div>{/each}</div>
      </details>
    </div>
  {:else}
    <p>The game ended before you could make a card decision in this deal.</p>
  {/each}
  {#if counting}
    <h4>Counted after pegging</h4>
    {#each counting.rows as row}
      <details class="recap-moment">
        <summary>{cribbageName(session, row.seat)}: {row.label.toLowerCase()}, {row.count.total} points</summary>
        <div class="recap-cards with-starter">{#each cribbageCards([...row.cards, counting.starter]) as card, index}
          <div><CardFace {card} />{#if index === 4}<span>Starter</span>{/if}</div>
        {/each}</div>
        <CribbageScoreTable count={row.count} />
      </details>
    {/each}
  {/if}
</section>

<style>
  .cribbage-recap { min-width: 0; }
  h3 { margin: 8px 0; font-size: 1rem; } h4 { margin: 8px 0; font-size: 0.875rem; }
  p { margin: 8px 0; font-size: 0.875rem; line-height: 1.45; }
  .recap-moment { padding-block: 8px; border-top: 1px solid #ffffff26; }
  summary { min-height: 44px; align-content: center; font-size: 0.875rem; font-weight: 700; cursor: pointer; }
  .recap-cards { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0; align-items: start; }
  .recap-cards > div { width: min(58px, calc((100% - 24px) / 5)); aspect-ratio: 1 / 1.452; flex: none; }
  .with-starter { margin-bottom: 28px; }
  .recap-cards span { font-size: 0.65rem; display: block; text-align: center; }
</style>
