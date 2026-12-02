<script lang="ts">
  import GuidedTrickRecap from "../../components/GuidedTrickRecap.svelte";
  import BridgeAuctionHistory from "./BridgeAuctionHistory.svelte";
  import { bridgeReviewMoments, type BridgeBoardReview } from "../../domain/bridgeDecisionReview";
  import type { BridgeSession } from "../../domain/bridgeSession";
  import { bridgeLearningRecap } from "../../domain/bridgeLearning";
  import { bridgeCallLongLabel, bridgeCallLabel } from "../../domain/bridgeAuction";
  import { bridgeBiddingSystems } from "../../domain/bridgeSystems";
  import { bridgeCardReviewCopy, bridgeGuidedReview } from "./bridgeGuidance";
  import { explainBridgeCall } from "./bridgeBidExplanation";
  import { bridgeDealerIndex, bridgeVulnerabilityForHand } from "./bridgePresentation";
  import { compassSeatLabels, formatCardList } from "../../presentation/cardDisplay";
  import { sortCardsForDisplay } from "../../presentation/cardOrdering";
  let { session, review }: { session: BridgeSession; review: BridgeBoardReview } = $props();
  let selected = $derived(bridgeReviewMoments(review));
  let hand = $derived(session.fullHand);
  let moments = $derived(hand.bridgeContract && session.view === "fullHand" ? selected.cards.length ? selected.cards.map(moment => {
    const copy = bridgeCardReviewCopy(moment);
    const result = bridgeGuidedReview(hand.completedTricks.slice(0, moment.number), hand.bridgeContract!)!;
    return { number: moment.number, title: copy.title, summary: copy.summary, explanation: `${result.winning} ${result.scoring}`, cards: moment.cards };
  }) : bridgeLearningRecap(hand.completedTricks, hand.bridgeContract).map(moment => {
    const result = bridgeGuidedReview(hand.completedTricks.slice(0, moment.number), hand.bridgeContract!)!;
    return { number: moment.number, title: moment.kind === "contract" ? "Contract decided" : moment.kind === "opening" ? "Opening trick" : "Last trick",
      summary: `${result.scoring} ${result.choice}`, explanation: `${result.winning} ${result.next}`, cards: moment.trick.cards };
  }) : []);
</script>

{#if selected.auction}
  {@const moment = selected.auction}
  <section class="auction-review" aria-label="Your auction in review">
    <h3>Your auction in review</h3>
    <strong>Call {moment.number}: {bridgeCallLongLabel(moment.call)}</strong>
    <p>{moment.points} HCP · {bridgeBiddingSystems[session.biddingSystem].name}</p>
    <p>{moment.call === moment.suggested ? "This agrees with the teaching policy." : `The teaching policy suggested ${bridgeCallLongLabel(moment.suggested)}. A different legal call is not automatically wrong.`}</p>
    <details>
      <summary>See bidding decision</summary>
      <p>{formatCardList(sortCardsForDisplay(moment.hand))}</p>
      <p>Shape: {moment.shape.S}♠ {moment.shape.H}♥ {moment.shape.D}♦ {moment.shape.C}♣</p>
      <BridgeAuctionHistory calls={[...moment.before, { seat: "You", call: bridgeCallLabel(moment.call) }]} dealerIndex={bridgeDealerIndex(hand)} vulnerability={bridgeVulnerabilityForHand(hand)} />
      <p>{explainBridgeCall(moment.call, moment.before, "You", session.biddingSystem)}</p>
      {#if moment.call !== moment.suggested}<p><strong>Suggested:</strong> {explainBridgeCall(moment.suggested, moment.before, "You", session.biddingSystem)}</p>{/if}
    </details>
  </section>
{/if}
{#if moments.length}<GuidedTrickRecap {moments} seatLabels={compassSeatLabels} />{/if}

<style>
  .auction-review { border-top: 1px solid #ffffff26; padding-top: 8px; min-width: 0; }
  h3 { font-size: 1rem; margin: 8px 0; }
  p { font-size: 0.875rem; line-height: 1.5; margin: 8px 0; overflow-wrap: anywhere; }
  summary { min-height: 44px; align-content: center; cursor: pointer; font-weight: 700; }
</style>
