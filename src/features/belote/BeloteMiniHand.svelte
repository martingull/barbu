<script lang="ts">
  import TrickMiniHandSurface from "../../components/TrickMiniHandSurface.svelte";
  import { createBeloteMiniHand, transitionBeloteMiniHand, beloteTensGoalMet } from "../../domain/beloteMiniHand";
  import { legalBeloteCards } from "../../domain/beloteRules";
  import type { ReviewedHandEvent } from "../../domain/reviewedHand";
  import { trickTakingSeats } from "../../domain/trickTakingScore";
  import { beloteTensMiniHand } from "../../games/belote";
  import { beloteTensMessage } from "../../lessons/belote/miniHand";
  import { beloteSuitNames, compareBeloteCards } from "../../presentation/beloteDisplay";
  import { compassSeatLabels } from "../../presentation/cardDisplay";
  import type { CustomExerciseContext } from "../featureServices";

  let { context }: { context: CustomExerciseContext } = $props();
  let session = $state.raw(createBeloteMiniHand());
  let hand = $derived(session.hand);
  let review = $derived(hand.phase === "review" ? hand.completedTricks.at(-1) : undefined);
  let trump = $derived(hand.contract!.trump);
  let met = $derived(beloteTensGoalMet(hand));
  function transition(event: ReviewedHandEvent) {
    if (event.type === "next-trick" && met) context.onComplete();
    else session = transitionBeloteMiniHand(session, event);
  }
</script>

<TrickMiniHandSurface title={beloteTensMiniHand.title} eyebrow="Trump: diamonds" gameName="Belote" coach={context.coach}
  total={2} number={hand.completedTricks.length + (review ? 0 : 1)} reviewed={!!review} seatLabels={compassSeatLabels} surfaceClassName="learning-play-surface"
  tableCards={(review?.cards ?? hand.currentTrick).map(p => ({ seat: trickTakingSeats[p.seat], card: p.card }))}
  winner={review?.cards.find(p => p.seat === review.winner)?.card.id}
  playable={{ cards: hand.hands[2], legalCardIds: legalBeloteCards(hand.hands[2], hand.currentTrick, trump, 2).map(c => c.id) }}
  compareCards={compareBeloteCards(trump)} message={beloteTensMessage(hand)}
  correctionText={hand.currentTrick.length ? `Follow ${beloteSuitNames[hand.currentTrick[0].card.suit].toLowerCase()}; you have that suit.` : ""}
  onRetry={met ? undefined : () => { session = createBeloteMiniHand(); }} onBack={context.onBack} onTransition={transition} />
