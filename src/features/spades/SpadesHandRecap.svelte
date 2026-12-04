<script lang="ts">
  import GuidedTrickRecap from "../../components/GuidedTrickRecap.svelte";
  import FeedbackBreakdown from "../../components/FeedbackBreakdown.svelte";
  import { spadesLearningScore, spadesLearningRecap } from "../../domain/spadesLearning";
  import { spadesPlayerSideSeats, spadesOpponentSideSeats } from "../../domain/spadesScoring";
  import type { SpadesSession } from "../../domain/spadesSession";
  import { formatSignedScore } from "../../presentation/scorePresentation";
  import { spadesDecisionCopy, spadesGuidedReview } from "./spadesGuidance";
  import { spadesReviewMoments, type SpadesHandReview } from "../../domain/spadesDecisionReview";
  import { formatCardList, partnershipSeatLabel, partnershipSeatLabels } from "../../presentation/cardDisplay";
  import { sortCardsForDisplay } from "../../presentation/cardOrdering";
  let { session, review }: { session: SpadesSession; review?: SpadesHandReview } = $props();
  let selected = $derived(spadesReviewMoments(review?.moments ?? []).cards);
  let moments = $derived(selected.length ? selected.map(moment => {
    const copy = spadesDecisionCopy(moment);
    const result = spadesGuidedReview(session.fullHand.completedTricks.slice(0, moment.number), session.bids)!;
    return { number: moment.number, title: copy.title, summary: copy.summary, explanation: `${result.winning} ${result.scoring}`, cards: moment.cards };
  }) : spadesLearningRecap(session.fullHand.completedTricks, session.bids).map(moment => {
    const review = spadesGuidedReview(session.fullHand.completedTricks.slice(0, moment.number), session.bids)!;
    return { number: moment.number, title: moment.nilFailed ? "Nil broken" : moment.targetReached ? "Bid reached" : moment.firstBag ? "First bag" : moment.facts?.trumped ? "Trump wins" : "Last trick",
      summary: review.scoring, explanation: `${review.winning} ${review.choice}`, cards: moment.trick.cards };
  }));
</script>

{#if review}
  {@const bid = review.bid}
  <section class="bid-review" aria-label="Your bid in review">
    <h3>Your bid in review</h3>
    <p>Locked bid: <strong>{bid.chosen === 0 ? "Nil" : bid.chosen}</strong> · Hand estimate: <strong>{bid.estimate.bid === 0 ? "Nil" : bid.estimate.bid}</strong></p>
    <p>{bid.chosen === bid.estimate.bid ? "Your bid matched the estimate." : "Your bid differed from the estimate. This is a guide to likely winners, not a guarantee or a grade."} Total bids: {bid.total} of 13 available tricks. {bid.total > 13 ? "At least one positive partnership bid must fall short." : bid.total < 13 ? "There are more tricks than positive bids; extra tricks can become bags." : "A nil winner can still leave fewer books available for positive bids."}</p>
    <details>
      <summary>See your starting cards</summary>
      <p>{formatCardList(sortCardsForDisplay(bid.hand))}</p>
      <FeedbackBreakdown breakdown={{ label: "Spades bid estimate", rows: [
        { label: "Plain-suit aces", value: String(bid.estimate.nonSpadeAces) },
        { label: "Supported kings", value: String(bid.estimate.protectedNonSpadeKings) },
        { label: "High spades", value: String(bid.estimate.highSpades) },
        { label: "Spades beyond three", value: String(bid.estimate.longSpades) },
        { label: "Nil candidate", value: bid.estimate.nilSuggested ? "Yes" : "No" }
      ] }} />
    </details>
  </section>
{/if}

<GuidedTrickRecap seatLabels={partnershipSeatLabels} {moments} />

{#each [{ label: "North + South", seats: spadesPlayerSideSeats, bags: session.bags.playerSide }, { label: "East + West", seats: spadesOpponentSideSeats, bags: session.bags.opponentSide }] as side}
  {@const score = spadesLearningScore(session.fullHand.completedTricks, session.bids, side.seats, side.bags)}
  <h3>{side.label}: {formatSignedScore(score.score)}</h3>
  <FeedbackBreakdown breakdown={{ label: `${side.label} scoring`, rows: [
    { label: "Bids", value: side.seats.map(seat => `${partnershipSeatLabel(seat)} ${session.bids[seat] === 0 ? "nil" : session.bids[seat]}`).join(" + ") },
    { label: "Bid books / target", value: `${score.won} / ${score.bid}` },
    ...(score.nilTricks ? [{ label: "Nil tricks", value: `${score.nilTricks} bags; excluded from the bid books` }] : []),
    { label: score.won >= score.bid ? "Bid made" : "Bid missed", value: `${formatSignedScore(score.contractPoints)} points` },
    { label: "Extra positive books", value: String(Math.max(0, score.won - score.bid)) },
    { label: "Total hand bags", value: `${score.extra} ${score.extra === 1 ? "bag" : "bags"} = +${score.extra} ${score.extra === 1 ? "point" : "points"}` },
    ...score.nilResults.map(nil => ({ label: `${partnershipSeatLabel(nil.seat)} nil`, value: `${nil.tricks} tricks: ${formatSignedScore(nil.score)}` })),
    { label: "Ten-bag penalty", value: String(-score.bagPenalty) },
    { label: "Bags at start", value: String(side.bags) },
    { label: "Hand total", value: formatSignedScore(score.score) },
    { label: "Bags carried", value: String(score.remainingBags) }
  ] }} />
{/each}

<style>
  h3 { font-size: 1rem; line-height: 1.3; margin: 12px 0 0; }
  .bid-review { border-top: 1px solid #ffffff26; min-width: 0; }
  p { font-size: 0.875rem; line-height: 1.5; margin: 8px 0; overflow-wrap: anywhere; }
  summary { min-height: 44px; align-content: center; cursor: pointer; font-weight: 700; }
</style>
