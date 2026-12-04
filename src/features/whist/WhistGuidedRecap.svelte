<script lang="ts">
  import WhistDecisionRecap from "./WhistDecisionRecap.svelte";
  import FeedbackBreakdown from "../../components/FeedbackBreakdown.svelte";
  import { whistLearningScore } from "../../domain/whistLearning";
  import type { WhistDecisionMoment } from "../../domain/whistDecisionReview";
  import type { FullHandState } from "../../domain/types";
  let { hand, decisions }: { hand: FullHandState; decisions: WhistDecisionMoment[] } = $props();
  let score = $derived(whistLearningScore(hand.completedTricks));
  const points = (tricks: number, value: number) => tricks <= 6
    ? `${tricks} tricks: none above six, so 0 points`
    : `${tricks} tricks - 6 = ${value} ${value === 1 ? "point" : "points"}`;
</script>

<FeedbackBreakdown breakdown={{ label: "Whist hand scoring", rows: [
  { label: "North + South", value: points(score.tricks.playerSide, score.points.playerSide) },
  { label: "East + West", value: points(score.tricks.opponentSide, score.points.opponentSide) },
  { label: "Honours", value: "Not scored at this table" },
  { label: "In Play", value: "First to 5 points wins a game; a rubber is first to two games." }
] }} />
<WhistDecisionRecap {hand} {decisions} />
