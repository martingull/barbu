<script lang="ts">
  import CardFace from "../../components/CardFace.svelte";
  import CountingMenuRow from "./CountingMenuRow.svelte";
  import { countChallengeAction, memoryChallengeAction, voidChallengeAction, type MemoryChallengeRecords } from "../../domain/cardMemoryChallenge";
  import { cashWinnerAction } from "../../domain/cashWinner";
  import { heartsMemoryAction } from "../../domain/heartsMemoryChallenge";
  import { memoryChallenges, type CountingChallengeAction } from "../../games/cardCounting";
  import { opponentProfiles, type OpponentProfile } from "../../domain/opponentProfiles";
  import type { Card } from "../../domain/types";
  import { opponentProfilePresentation } from "../../presentation/opponentProfiles";

  let { action, records, best, onOpen }: {
    action: CountingChallengeAction;
    records?: MemoryChallengeRecords; best?: number; onOpen: () => void;
  } = $props();

  const coverCards: Record<typeof action, Card[]> = {
    [memoryChallengeAction]: [{ id: "KS", rank: "K", suit: "S" }, { id: "AS", rank: "A", suit: "S" }],
    [voidChallengeAction]: [{ id: "7H", rank: "7", suit: "H" }, { id: "9C", rank: "9", suit: "C" }],
    [countChallengeAction]: [{ id: "9H", rank: "9", suit: "H" }, { id: "KH", rank: "K", suit: "H" }],
    [cashWinnerAction]: [{ id: "AS", rank: "A", suit: "S" }, { id: "QH", rank: "Q", suit: "H" }],
    [heartsMemoryAction]: [{ id: "QH", rank: "Q", suit: "H" }, { id: "QS", rank: "Q", suit: "S" }]
  };
  let challenge = $derived(memoryChallenges[action]);
  let length = $derived(challenge.rounds);
  let summary = $derived("ruleset" in challenge ? `${challenge.ruleset} · ${challenge.summary}` : challenge.summary);
  let rounds = $derived(Array.from({ length }, (_, index) => index));
  let bestLevel = $derived(opponentProfiles.reduce<OpponentProfile | undefined>((best, level) => {
    const result = records?.[level];
    return result && (!best || result.best >= (records?.[best]?.best ?? 0)) ? level : best;
  }, undefined));
  let bestScore = $derived(bestLevel ? records?.[bestLevel]?.best : best);
  let detail = $derived(bestScore !== undefined ? `Best ${bestScore}/${length}${bestLevel ? ` \u00b7 ${opponentProfilePresentation(bestLevel).difficulty}` : ""}`
    : `${length} rounds`);
</script>

<CountingMenuRow title={challenge.title} {summary} {detail} {onOpen} featured>
  {#snippet art()}
    <span class="challenge-art">
      {#each coverCards[action] as card (card.id)}
        <span><CardFace {card} decorative /></span>
      {/each}
    </span>
  {/snippet}
  {#snippet progress()}
    <span class="score-marks" aria-hidden="true">
      {#each rounds as index}<span class:scored={index < (bestScore ?? 0)}></span>{/each}
    </span>
  {/snippet}
</CountingMenuRow>

<style>
  .score-marks { display: flex; gap: 3px; margin-top: 1px; }
  .score-marks > span { width: 12px; height: 3px; border-radius: 2px; background: #acc0ae80; }
  .score-marks > span.scored { background: #e9cc78; }
  .challenge-art { display: grid; grid-template-columns: 15px 35px; align-items: center; }
  .challenge-art > span { width: 35px; aspect-ratio: 5/7; transform: translateY(-2px) rotate(-8deg); filter: drop-shadow(0 2px 2px #07120c65); }
  .challenge-art > span + span { transform: translateY(2px) rotate(7deg); }
</style>
