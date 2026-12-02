<script lang="ts">
  import GuidedTrickRecap from "../../components/GuidedTrickRecap.svelte";
  import { beloteGuidedRecap } from "./beloteGuidance";
  import { belotePosition, type BeloteSession } from "../../domain/beloteSession";
  import type { BeloteDecisionMoment } from "../../domain/beloteDecisionReview";
  import { compassSeatLabels, suitSymbol } from "../../presentation/cardDisplay";
  import { beloteSeatNames } from "../../presentation/beloteDisplay";
  let { session, decisions }: { session: BeloteSession; decisions: BeloteDecisionMoment[] } = $props();
</script>
{#if session.hand.completedTricks.length}
  <GuidedTrickRecap moments={beloteGuidedRecap(belotePosition(session.hand, 2), decisions)} seatLabels={compassSeatLabels} />
{:else}
  <section aria-label="Your taking round in review">
    <h3>Taking round</h3>
    <p>Both rounds passed out. No points are awarded.</p>
    <ol>{#each session.hand.calls as call}<li>{beloteSeatNames[call.seat]}: {call.trump ? `Take ${suitSymbol(call.trump)}` : "Pass"}</li>{/each}</ol>
  </section>
{/if}
