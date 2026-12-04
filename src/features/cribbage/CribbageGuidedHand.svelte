<script lang="ts">
  import { untrack } from "svelte";
  import { createGuidedHandFeature, guidedLessonRecommendation } from "../guidedHandFeature";
  import { createCribbageGuidedSession, transitionCribbageGuidedSession, replayCribbageGuidedSession } from "../../domain/cribbageLearning";
  import { cribbageLegalCards, type CribbageAction } from "../../domain/cribbage";
  import { cribbageDef } from "../../games/cribbage";
  import { cribbageGuidedRecommendation } from "./cribbageGuidance";
  import CribbageHandView from "./CribbageHandView.svelte";
  import type { HapticFeedback } from "../hapticFeedback";
  import { withCribbageHaptics } from "./cribbageHaptics";
  let { seed, haptics, onBack, onIndependentPlay, onLesson }: {
    seed: number; haptics: HapticFeedback; onBack: () => void; onIndependentPlay: () => void; onLesson?: (action: string) => void;
  } = $props();
  const feature = untrack(() => createGuidedHandFeature(seed, {
    create: createCribbageGuidedSession, transition: transitionCribbageGuidedSession, replay: replayCribbageGuidedSession
  }));
  let discards = $state<string[]>([]);
  const snapshot = () => ({ session: $feature.session.session, selectedCardId: $feature.selectedCardId, discards });
  const recommendation = $derived(guidedLessonRecommendation(cribbageDef.learnSteps,
    cribbageGuidedRecommendation($feature.session), onLesson));
  function select(id: string) { withCribbageHaptics(haptics, snapshot, () => {
    if ($feature.session.review || !cribbageLegalCards($feature.session.session).includes(id)) return;
    if ($feature.session.session.game.phase === "crib") discards = discards.includes(id) ? discards.filter(card => card !== id) : discards.length < 2 ? [...discards, id] : discards;
    else feature.select(id);
  }); }
  function act(action: CribbageAction) { withCribbageHaptics(haptics, snapshot, () => { feature.dispatch(action); if (!$feature.error) discards = []; }); }
  function replay() { discards = []; feature.replay(); }
</script>

<CribbageHandView session={$feature.session.session} selectedCardId={$feature.selectedCardId} {discards} error={$feature.error}
  guided={$feature.session} {recommendation} onSelect={select} onAction={act} {onBack} onNew={replay} {onIndependentPlay} />
