<script lang="ts">
  import CardChoiceHand from "../../components/CardChoiceHand.svelte";
  import GameResult from "../../components/GameResult.svelte";
  import { tarotMatchComplete, tarotSeats, type TarotSession } from "../../domain/tarotSession";
  import { tarotContract } from "../../domain/tarotContracts";
  import { compassSeatLabels } from "../../presentation/cardDisplay";
  import { tarotCardArt } from "../../presentation/tarotCardArt";
  import { signedTarotScore, sortTarotHand } from "./tarotPresentation";
  let { session, onNext, onReplay, onNew }: { session: TarotSession; onNext: () => void; onReplay: () => void; onNew: () => void } = $props();
  let hand = $derived(session.hand);
  let result = $derived(hand.result);
  let complete = $derived(tarotMatchComplete(session));
  let leaders = $derived(tarotSeats.filter(seat => session.scores[seat] === Math.max(...Object.values(session.scores))));
  let title = $derived(complete ? leaders.length > 1 ? "Match tied" : leaders[0] === "You" ? "You win the Tarot match" : `${compassSeatLabels[leaders[0]]} wins the match`
    : hand.phase === "passed-out" ? "Everyone passed" : hand.phase === "petit-sec" ? "Petit sec: deal cancelled" : "Deal complete");
  let summary = $derived(result ? `${compassSeatLabels[result.taker]} ${result.won ? "made" : "lost"} ${result.bid}: ${result.cardPoints} points with ${result.bouts} bouts. Target: ${result.target}.`
    : hand.phase === "petit-sec" ? `${compassSeatLabels[hand.petitSec!]} was dealt trump 1 without another trump or the Excuse. No score; deal again with the next dealer.` : "No one took the contract. No score; the dealer rotates.");
</script>

<GameResult game="French Tarot" {title} {summary} completion={complete ? "match" : null} />
{#if result}
  <section aria-label="Tarot score calculation" class="calculation">
    <dl>
      <div><dt>Taker card points</dt><dd>{result.cardPoints}</dd></div>
      <div><dt>Defense card points</dt><dd>{result.totals.defense.halfPoints / 2}</dd></div>
      <div><dt>Bouts / target</dt><dd>{result.bouts} / {result.target}</dd></div>
      {#if result.cardPoints !== result.countedPoints}<div><dt>Rounded for settlement</dt><dd>{result.countedPoints}</dd></div>{/if}
      <div><dt>Contract margin</dt><dd>{signedTarotScore(result.margin)}</dd></div>
      <div><dt>Base + margin</dt><dd>{signedTarotScore(result.contractScore)}</dd></div>
      <div><dt>Petit au bout</dt><dd>{signedTarotScore(result.petitBonus)}</dd></div>
      <div><dt>Contract multiplier</dt><dd>×{result.multiplier}</dd></div>
      <div><dt>Poignées</dt><dd>{signedTarotScore(result.handfulBonus)}</dd></div>
      <div><dt>Chelem</dt><dd>{signedTarotScore(result.slamBonus)}</dd></div>
      <div><dt>Taker receives / pays</dt><dd>{signedTarotScore(result.awarded[result.taker])}</dd></div>
      <div><dt>Each defender</dt><dd>{signedTarotScore(-result.perDefender)}</dd></div>
    </dl>
  </section>
  <section aria-label="Cards set aside" class="aside">
    <h3>{hand.discard.length ? "Discard scored for taker" : tarotContract(result.bid).dog === "defenders" ? "Chien scored for defense" : "Chien scored for taker"}</h3>
    <CardChoiceHand cards={sortTarotHand(hand.discard.length ? hand.discard : hand.dog).map(tarotCardArt)} readonly
      ariaLabel="Scored chien cards" className="tarot-result-cards" cardClassName="card hand-card" onSelect={() => {}} />
  </section>
{/if}
<section aria-label="Tarot match scores">
  <h3>Match scores ({session.scoredDeals} / 4 deals)</h3>
  <table class="scores">
    <thead><tr><th>Seat</th><th>Deal</th><th>Total</th></tr></thead>
    <tbody>{#each tarotSeats as seat}<tr><th>{compassSeatLabels[seat]}{seat === "You" ? " (you)" : ""}</th><td>{signedTarotScore(result?.awarded[seat] ?? 0)}</td><td>{signedTarotScore(session.scores[seat])}</td></tr>{/each}</tbody>
  </table>
</section>
<div class="action-row">
  {#if !complete}<button type="button" class="secondary-action" onclick={onReplay}>Replay deal</button>{/if}
  <button class="primary-action" type="button" onclick={complete ? onNew : onNext}>{complete ? "New match" : "Next deal"}</button>
</div>

<style>
  .calculation dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); margin: 0; gap: 6px; color: #f7faf3; }
  .calculation dl > div { display: flex; flex-direction: column; border-bottom: 1px solid #ffffff26; padding: 6px 2px; min-width: 0; }
  dt { color: #cddbcc; font-size: 0.75rem; }
  dd { margin: 2px 0 0; font-size: 1rem; font-weight: 700; }
  h3 { margin: 8px 0 4px; font-size: 0.9rem; color: #f5f1cf; }
  .aside :global(.tarot-result-cards) { display: grid; grid-template-columns: repeat(6,minmax(0,1fr)); gap: 4px; }
  .aside :global(.tarot-result-cards .hand-card) { min-width: 0; width: 100%; max-width: 64px; padding: 0; aspect-ratio: 500 / 726; }
  .scores { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 0.85rem; color: #f7faf3; }
  .scores th, .scores td { padding: 5px 3px; border-bottom: 1px solid #ffffff26; text-align: right; }
  .scores th:first-child { text-align: left; }
</style>
