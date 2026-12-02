<script lang="ts">
  import { whistCompletedDecisions, type WhistDecisionMoment } from "../../domain/whistDecisionReview";
  import { whistLearningPosition } from "../../domain/whistLearning";
  import type { WhistSession } from "../../domain/whistSession";
  import { whistDef } from "../../games/whist";
  import { guidedLessonRecommendation } from "../guidedHandFeature";
  import GuidedPracticeLink from "../../components/GuidedPracticeLink.svelte";
  import WhistDecisionRecap from "./WhistDecisionRecap.svelte";
  import { whistGuidedRecommendation } from "./whistGuidance";

  let { session, onLesson }: { session: WhistSession; onLesson?: (action: string) => void } = $props();
  let opened = $state(false);
  let decisions = $state<WhistDecisionMoment[] | null>(null);
  let recommendation = $derived(decisions && guidedLessonRecommendation(whistDef.learnSteps,
    whistGuidedRecommendation(session.fullHand.completedTricks, whistLearningPosition(session.fullHand).trump, undefined, decisions), onLesson));

  function toggle() {
    if (!opened && decisions === null) decisions = whistCompletedDecisions(session);
    opened = !opened;
  }
</script>

<button class="secondary-action" aria-expanded={opened} onclick={toggle} type="button">{opened ? "Hide decision review" : "Review your decisions"}</button>
{#if opened && decisions}
  <WhistDecisionRecap hand={session.fullHand} {decisions} />
  {#if recommendation}<GuidedPracticeLink {recommendation} />{/if}
{/if}
