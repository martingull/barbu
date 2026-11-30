<script lang="ts">
  import { untrack } from "svelte";
  import TrickMiniHand from "../../components/TrickMiniHand.svelte";
  import { heartsPoints } from "../../domain/heartsRules";
  import { createHeartsMiniHand, heartsMiniHandComplete, heartsMiniHandLength, transitionHeartsMiniHand, voidDiscard, type HeartsMiniHandId } from "../../domain/heartsMiniHand";
  import type { ReviewedHandEvent } from "../../domain/reviewedHand";
  import type { LearnPathStep } from "../../games/tableFactory";
  import { heartsMiniHandCorrection, heartsMiniHandPrompt, heartsMiniHandReview, heartsVoidRecap } from "../../lessons/hearts/miniHand";
  import type { CustomExerciseContext } from "../featureServices";

  let { context, entry }: { context: CustomExerciseContext; entry: LearnPathStep<HeartsMiniHandId> } = $props();
  let session = $state.raw(untrack(() => createHeartsMiniHand(entry.action)));

  function transition(event: ReviewedHandEvent) {
    session = transitionHeartsMiniHand(session, event);
    if (heartsMiniHandComplete(session)) context.onComplete();
  }
</script>

<TrickMiniHand {session} title={entry.title} gameName="Hearts" coach={context.coach} total={heartsMiniHandLength}
  priorTricks={session.priorTricks} highlightLegal={entry.action === "first-tricks"} isPenalty={card => heartsPoints(card) > 0}
  prompt={(hand, number) => heartsMiniHandPrompt(entry.action, hand, number)} correctionFor={heartsMiniHandCorrection}
  onRetry={entry.action === "use-void" && voidDiscard(session)?.id !== "QS" ? () => { session = createHeartsMiniHand(entry.action); } : undefined}
  explain={(trick, number) => entry.action === "use-void" && number === heartsMiniHandLength
    ? heartsVoidRecap(session) : heartsMiniHandReview(entry.action, trick, number)} onBack={context.onBack} onTransition={transition} />
