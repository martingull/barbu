<script lang="ts">
  import GameResult from "../../components/GameResult.svelte";
  import BarbuScorecard from "./BarbuScorecard.svelte";
  import type { BarbuSession } from "../../domain/barbuSession";
  import { formatOrdinal, formatSignedScore, scoreSeatLabel } from "../../presentation/scorePresentation";
  import { barbuRunPresentation } from "./barbuRunPresentation";
  import BarbuProgressionResult from "./BarbuProgressionResult.svelte";
  import type { MatchMilestone } from "../../domain/matchRecords";
  export let session: BarbuSession;
  export let milestone: MatchMilestone | undefined = undefined;
  export let completedChallenges: string[] = [];
  $: ({ fullHandRunResultTitle, fullHandRunResultSummary, fullHandRunStandings, fullHandRunWinnerLabel,
    fullHandRunPlayerStanding, fullHandRunBestContractLabel, fullHandRunWeakestContractLabel } = barbuRunPresentation(session));
</script>

<GameResult game="Barbu" completion="session" title={fullHandRunResultTitle} summary={fullHandRunResultSummary} />
<BarbuProgressionResult {session} {milestone} {completedChallenges} />
<div class="full-hand-run-score" aria-label="Play Barbu score">
  {#each fullHandRunStandings as standing}
    <div><span>{formatOrdinal(standing.rank)} {scoreSeatLabel(standing.seat)}</span><strong>{formatSignedScore(standing.score)}</strong></div>
  {/each}
</div>
  <div class="run-final-summary" aria-label="Play Barbu settlement">
    <div>
      <span>Winner</span>
      <strong>{fullHandRunWinnerLabel}</strong>
    </div>
    <div>
      <span>Your place</span>
      <strong>{fullHandRunPlayerStanding ? formatOrdinal(fullHandRunPlayerStanding.rank) : "Done"}</strong>
    </div>
    <div>
      <span>Strongest</span>
      <strong>{fullHandRunBestContractLabel}</strong>
    </div>
    <div>
      <span>Weakest</span>
      <strong>{fullHandRunWeakestContractLabel}</strong>
    </div>
  </div>

<BarbuScorecard {session} label="Play Barbu results" />

<style>
  :global(.topbar.table-play-topbar:has(+ .barbu-session-surface) .eyebrow) {
    display: block;
    margin: 0 0 2px;
    font-size: 0.625rem;
    line-height: 1.1;
  }
  :global(.barbu-session-surface.compact-result.table-hidden),
  :global(.barbu-session-surface.compact-result.table-hidden .table-play-panel) {
    display: flex;
    flex-direction: column;
    height: auto;
    overflow: visible;
  }
  :global(.barbu-session-surface.compact-result .table-play-panel > *) { flex: none; }
  :global(.barbu-session-surface.compact-result .run-scorecard),
  :global(.barbu-session-surface.compact-result .run-final-summary) {
    grid-auto-rows: max-content;
    align-content: start;
  }
  :global(.barbu-session-surface.compact-result .action-row) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  :global(.barbu-session-surface.compact-result .action-row:has(> :nth-child(3))) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  :global(.barbu-session-surface.compact-result .action-row > button) {
    min-height: 44px;
    min-width: 0;
    padding: 6px;
    overflow-wrap: anywhere;
  }
</style>
