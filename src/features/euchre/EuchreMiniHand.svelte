<script lang="ts">
  import TrickMiniHandSurface from "../../components/TrickMiniHandSurface.svelte";
  import { createEuchreMiniHand, euchreDrawGoalMet, euchreMiniLength, transitionEuchreMiniHand } from "../../domain/euchreMiniHand";
  import { legalEuchreCards } from "../../domain/euchreRules";
  import type { ReviewedHandEvent } from "../../domain/reviewedHand";
  import { trickTakingSeats } from "../../domain/trickTakingScore";
  import { euchreDrawMiniHand } from "../../games/euchre";
  import { euchreDrawMessage, euchreDrawCorrection } from "../../lessons/euchre/miniHand";
  import { compassSeatLabels } from "../../presentation/cardDisplay";
  import { compareEuchreCards } from "../../presentation/euchreDisplay";
  import type { CustomExerciseContext } from "../featureServices";

  let { context }: { context: CustomExerciseContext } = $props();
  let session = $state.raw(createEuchreMiniHand());
  let hand = $derived(session.hand);
  let review = $derived(hand.phase === "review" ? hand.completedTricks.at(-1) : undefined);
  let number = $derived(hand.completedTricks.length + (review ? 0 : 1));
  let trump = $derived(hand.contract!.trump);
  let met = $derived(euchreDrawGoalMet(hand));
  function transition(event: ReviewedHandEvent) {
    if (event.type === "next-trick" && met) context.onComplete();
    else session = transitionEuchreMiniHand(session, event);
  }
</script>

<TrickMiniHandSurface title={euchreDrawMiniHand.title} eyebrow="Trump: hearts" gameName="Euchre" coach={context.coach}
  total={euchreMiniLength} {number} reviewed={!!review} seatLabels={compassSeatLabels} surfaceClassName="learning-play-surface"
  tableCards={(review?.cards ?? hand.currentTrick).map(p => ({ seat: trickTakingSeats[p.seat], card: p.card }))}
  winner={review?.cards.find(p => p.seat === review.winner)?.card.id}
  playable={{ cards: hand.hands[2], legalCardIds: legalEuchreCards(hand.hands[2], hand.currentTrick, trump).map(c => c.id) }}
  compareCards={compareEuchreCards(trump)} message={euchreDrawMessage(hand)} correctionText={euchreDrawCorrection(hand)}
  onRetry={met ? undefined : () => { session = createEuchreMiniHand(); }} onBack={context.onBack} onTransition={transition} />
