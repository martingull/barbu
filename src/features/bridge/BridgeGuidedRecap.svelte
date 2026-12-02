<script lang="ts">
  import BridgeBoardReview from "./BridgeBoardReview.svelte";
  import FeedbackBreakdown from "../../components/FeedbackBreakdown.svelte";
  import type { BridgeBoardReview as BoardReview } from "../../domain/bridgeDecisionReview";
  import type { BridgeSession } from "../../domain/bridgeSession";
  let { session, review }: { session: BridgeSession; review: BoardReview } = $props();
  let hand = $derived(session.fullHand);
</script>

<FeedbackBreakdown breakdown={{ label: "Bridge guided board", rows: [
  { label: "Target", value: `Six base tricks + level ${hand.bridgeContract!.level} = ${hand.bridgeContract!.target}` },
  { label: "In Play", value: "Duplicate points are recorded by board." }
] }} />
<BridgeBoardReview {session} {review} />
