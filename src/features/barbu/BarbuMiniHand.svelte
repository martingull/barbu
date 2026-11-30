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
    if (barbuMiniComplete(session)) context.onComplete();
  }
</script>

<TrickMiniHand {session} title="Keep a low exit" eyebrow="No Last Two" gameName="Barbu" coach={context.coach}
  total={barbuMiniLength} {priorTricks} prompt={barbuMiniPrompt} explain={barbuMiniReview}
  correctionFor={() => "Hearts were led. You still have a heart, so you must follow suit."}
  onRetry={avoidedTwelfth(session.fullHand) ? undefined : () => { session = createBarbuMiniHand(); }}
  onBack={context.onBack} onTransition={transition} />
