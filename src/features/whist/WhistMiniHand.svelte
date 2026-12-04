<script lang="ts">
  import { partnershipSeatLabels } from "../../presentation/cardDisplay";
  import TrickMiniHand from "../../components/TrickMiniHand.svelte";
  import type { ReviewedHandEvent } from "../../domain/reviewedHand";
  import { createWhistMiniHand, transitionWhistMiniHand, whistMiniHandComplete, whistMiniHandLength, whistReturnGoalMet } from "../../domain/whistMiniHand";
  import { whistMiniHandCorrection, whistMiniHandPrompt, whistMiniHandReview, whistMiniHandTrump } from "../../lessons/whist/miniHand";
  import type { CustomExerciseContext } from "../featureServices";

  let { context }: { context: CustomExerciseContext } = $props();
  let session = $state.raw(createWhistMiniHand());

  function transition(event: ReviewedHandEvent) {
    session = transitionWhistMiniHand(session, event);
    if (whistMiniHandComplete(session)) context.onComplete();
  }
</script>

<TrickMiniHand seatLabels={partnershipSeatLabels} {session} title="Return the suit" eyebrow={whistMiniHandTrump(session.fullHand)} gameName="Whist" coach={context.coach}
  total={whistMiniHandLength} onRetry={whistReturnGoalMet(session.fullHand.completedTricks) ? undefined : () => { session = createWhistMiniHand(); }}
  highlightLegal prompt={whistMiniHandPrompt} correctionFor={whistMiniHandCorrection}
  explain={(trick, number) => whistMiniHandReview(session.fullHand, trick, number)} onBack={context.onBack} onTransition={transition} />
