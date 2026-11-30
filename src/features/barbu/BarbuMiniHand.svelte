<script lang="ts">
  import TrickMiniHand from "../../components/TrickMiniHand.svelte";
  import { avoidedTwelfth, barbuMiniComplete, barbuMiniLength, createBarbuMiniHand, priorTricks, transitionBarbuMini } from "../../domain/barbuMiniHand";
  import type { ReviewedHandEvent } from "../../domain/reviewedHand";
  import { barbuMiniPrompt, barbuMiniReview } from "../../lessons/barbu/miniHand";
  import type { CustomExerciseContext } from "../featureServices";

  let { context }: { context: CustomExerciseContext } = $props();
  let session = $state.raw(createBarbuMiniHand());
  function transition(event: ReviewedHandEvent) {
    session = transitionBarbuMini(session, event);
    if (barbuMiniComplete(session)) {
      if (avoidedTwelfth(session.fullHand)) context.onComplete();
      else session = createBarbuMiniHand();
    }
  }
</script>

<TrickMiniHand {session} title="Keep a low exit" eyebrow="No Last Two" gameName="Barbu" coach={context.coach}
  total={barbuMiniLength} {priorTricks} prompt={barbuMiniPrompt} explain={barbuMiniReview}
  correctionFor={() => "Hearts were led. You still have a heart, so you must follow suit."}
  finishLabel={avoidedTwelfth(session.fullHand) ? "Finish mini-hand" : "Retry mini-hand"}
  onBack={context.onBack} onTransition={transition} />
