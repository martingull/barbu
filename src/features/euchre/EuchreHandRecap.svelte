<script lang="ts">
  import GuidedTrickRecap from "../../components/GuidedTrickRecap.svelte";
  import { euchreGuidedRecap } from "./euchreGuidance";
  import { euchrePosition, type EuchreSession } from "../../domain/euchreSession";
  import type { EuchreDecisionMoment } from "../../domain/euchreDecisionReview";
  import { compassSeatLabels, suitSymbol } from "../../presentation/cardDisplay";
  import { euchreSeatNames } from "../../presentation/euchreDisplay";
  let { session, decisions }: { session: EuchreSession; decisions: EuchreDecisionMoment[] } = $props();
</script>
{#if session.hand.completedTricks.length}
  <GuidedTrickRecap moments={euchreGuidedRecap(euchrePosition(session.hand, 2), decisions)} seatLabels={compassSeatLabels} />
{:else}
  <section aria-label="Your calling round in review">
    <h3>Calling round</h3><p>Both rounds passed out. No points are awarded.</p>
    <ol>{#each session.hand.calls as call}<li>{euchreSeatNames[call.seat]}: {call.trump ? `Call ${suitSymbol(call.trump)}${call.alone ? " alone" : ""}` : "Pass"}</li>{/each}</ol>
  </section>
{/if}
