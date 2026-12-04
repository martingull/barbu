<script lang="ts">
  import { partnershipSeatLabels } from "../../presentation/cardDisplay";
  import TrickMiniHand from "../../components/TrickMiniHand.svelte";
  import { createSpadesMiniHand, savedTrumpGoalMet, spadesMiniHandComplete, spadesMiniHandLength, transitionSpadesMiniHand } from "../../domain/spadesMiniHand";
  import type { ReviewedHandEvent } from "../../domain/reviewedHand";
  import { spadesPartnerMiniHand } from "../../games/spades";
  import { spadesMiniHandPrompt, spadesMiniHandReview } from "../../lessons/spades/miniHand";
  import type { CustomExerciseContext } from "../featureServices";

  let { context }: { context: CustomExerciseContext } = $props();
  let session = $state.raw(createSpadesMiniHand());

  function transition(event: ReviewedHandEvent) {
    session = transitionSpadesMiniHand(session, event);
    if (spadesMiniHandComplete(session)) context.onComplete();
  }
</script>

<TrickMiniHand seatLabels={partnershipSeatLabels} {session} title={spadesPartnerMiniHand.title} gameName="Spades" coach={context.coach} total={spadesMiniHandLength}
  onRetry={savedTrumpGoalMet(session.fullHand.completedTricks) ? undefined : () => { session = createSpadesMiniHand(); }}
  prompt={spadesMiniHandPrompt} explain={(trick, number) => spadesMiniHandReview(session.fullHand, trick, number)}
  onBack={context.onBack} onTransition={transition} />
