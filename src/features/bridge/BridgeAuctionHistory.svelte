<script lang="ts">
  import { bridgeCallLabel, bridgeCallLongLabel } from "../../domain/bridgeAuction";
  import { trickTakingSeats } from "../../domain/trickTakingScore";
  import type { BridgeAuctionCall } from "../../domain/types";
  import { bridgeSeatLabel } from "./bridgePresentation";

  let { calls, dealerIndex, vulnerability }: { calls: BridgeAuctionCall[]; dealerIndex: number; vulnerability: string } = $props();
  let history: HTMLDivElement | undefined = $state();
  let rounds = $derived(Array.from({ length: Math.max(1, Math.ceil((dealerIndex + calls.length) / trickTakingSeats.length)) },
    (_, round) => trickTakingSeats.map((_, seat) => calls[round * trickTakingSeats.length + seat - dealerIndex])));

  $effect(() => {
    // Keep the latest calls in view when an auction runs past the visible rows.
    rounds;
    if (history) history.scrollTop = history.scrollHeight;
  });
</script>

<section class="auction-history" aria-label="Bridge auction history">
  <div class="history-heading">
    <h3>Auction history</h3>
    <span>Vulnerability: {vulnerability}</span>
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (Long auctions must be keyboard-scrollable.) -->
  <div class="history-scroll" bind:this={history} role="region" aria-label="Auction calls" tabindex={rounds.length > 4 ? 0 : undefined}>
    <table>
      <thead><tr>
        {#each trickTakingSeats as seat (seat)}
          <th scope="col" class:player={seat === "You"}>{bridgeSeatLabel(seat)}</th>
        {/each}
      </tr></thead>
      <tbody>
        {#each rounds as round}
          <tr>
            {#each round as call}
              <td aria-label={call ? bridgeCallLongLabel(call.call) : undefined}>{call ? bridgeCallLabel(call.call) : ""}</td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</section>

<style>
  .auction-history { display: grid; gap: 4px; padding-block: 7px; border-top: 1px solid #f5f1cf30; }
  .history-heading { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 2px 8px; color: #dbe7d1; font-size: 0.75rem; }
  .history-heading h3 { margin: 0; font-size: 0.85rem; color: #f7faf3; }
  .history-scroll { max-height: 7rem; overflow-y: auto; }
  table { width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 0; text-align: center; }
  th, td { height: 22px; padding: 1px 4px; font-size: 0.78rem; }
  th { position: sticky; top: 0; background: #213a2e; color: #dbe7d1; font-weight: 700; }
  .player { color: #f5f1cf; }
  td { border-bottom: 1px solid #f5f1cf24; font-weight: 800; }
</style>
