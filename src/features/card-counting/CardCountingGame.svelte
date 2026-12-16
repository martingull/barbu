<script lang="ts">
  import GameLearning from "../GameLearning.svelte";
  import { cardCountingDef, cardCountingExercises, isCountingChallengeAction, memoryChallenges } from "../../games/cardCounting";
  import type { FeatureServices } from "../featureServices";
  import type { HapticFeedback } from "../hapticFeedback";
  import type { PracticeEntry, TableMode } from "../../games/tableFactory";
  import MemoryHand from "./MemoryHand.svelte";
  import MemorySkill from "./MemorySkill.svelte";
  import MemoryChallenge from "./MemoryChallenge.svelte";
  import CashWinner from "./CashWinner.svelte";
  import HeartsMemoryChallenge from "./HeartsMemoryChallenge.svelte";
  import MemoryChallengeTile from "./MemoryChallengeTile.svelte";
  import CountingExerciseTile from "./CountingExerciseTile.svelte";
  import { countChallengeAction, isMemoryChallengeAction, memoryChallengeAction, voidChallengeAction, type MemoryChallengeAction, type MemoryChallengeRecords } from "../../domain/cardMemoryChallenge";
  import { createMemoryChallengeStore } from "../../persistence/cardMemoryChallengeSave";
  import { createSaveStore } from "../../persistence/saveStore";
  import { cashWinnerAction } from "../../domain/cashWinner";
  import { heartsMemoryAction } from "../../domain/heartsMemoryChallenge";
  import { memorySkills, type MemorySkillAction } from "../../lessons/card-counting/skills";
  let { haptics, ...services }: FeatureServices & { haptics: HapticFeedback } = $props();
  let tab = $state<TableMode>("learn");
  const storage = () => typeof localStorage === "undefined" ? undefined : localStorage;
  function bestStore(action: typeof cashWinnerAction | typeof heartsMemoryAction, key: string) {
    return createSaveStore(key, value => {
      const best = (value as { best?: unknown } | null)?.best;
      return typeof best === "number" && Number.isInteger(best) && best >= 0 && best <= memoryChallenges[action].rounds ? { best } : null;
    }, storage);
  }
  const bestStores = {
    [cashWinnerAction]: bestStore(cashWinnerAction, "barbu.cashWinnerBest.v3"),
    [heartsMemoryAction]: bestStore(heartsMemoryAction, "barbu.heartsMemoryBest.v2")
  };
  let bests = $state({
    [cashWinnerAction]: bestStores[cashWinnerAction].load()?.best,
    [heartsMemoryAction]: bestStores[heartsMemoryAction].load()?.best
  });
  function saveBest(action: keyof typeof bests, score: number) {
    const best = Math.max(bests[action] ?? 0, score);
    bests[action] = best;
    try { bestStores[action].write({ best }); } catch { /* The best stays visible for this visit. */ }
  }
  const stores = {
    [memoryChallengeAction]: createMemoryChallengeStore(storage, memoryChallengeAction),
    [voidChallengeAction]: createMemoryChallengeStore(storage, voidChallengeAction),
    [countChallengeAction]: createMemoryChallengeStore(storage, countChallengeAction)
  };
  let records = $state<Record<MemoryChallengeAction, MemoryChallengeRecords>>({
    [memoryChallengeAction]: stores[memoryChallengeAction].load() ?? {},
    [voidChallengeAction]: stores[voidChallengeAction].load() ?? {},
    [countChallengeAction]: stores[countChallengeAction].load() ?? {}
  });

  function saveRecords(action: MemoryChallengeAction, next: MemoryChallengeRecords) {
    records[action] = next;
    try { stores[action].write(next); } catch { /* The personal best stays visible for this visit. */ }
  }
</script>

{#snippet activityEntry(entry: PracticeEntry, onOpen: () => void)}
  {#if isMemoryChallengeAction(entry.action)}
    <MemoryChallengeTile action={entry.action} records={records[entry.action]} {onOpen} />
  {:else if isCountingChallengeAction(entry.action)}
    <MemoryChallengeTile action={entry.action} best={bests[entry.action]} {onOpen} />
  {:else}
    <CountingExerciseTile {entry} {onOpen} />
  {/if}
{/snippet}

<GameLearning {...services} definition={cardCountingDef} gameName="Card Counting" {tab} resources={[]} embeddedTable
  {activityEntry}
  onTab={next => { tab = next; }}
  loadExercise={(action, seed) => {
    if (!isCountingChallengeAction(action) && !cardCountingExercises.some(exercise => exercise.action === action) && !memorySkills.some(skill => skill.action === action)) throw Error("Unknown memory exercise.");
    return { seed: seed() };
  }} exerciseTitle={action => isCountingChallengeAction(action) ? memoryChallenges[action].title : memorySkills.find(skill => skill.action === action)?.title ?? cardCountingExercises.find(exercise => exercise.action === action)?.title ?? "Memory"}
  drillTitle={() => "Memory"} resultMessage={(clean) => clean ? "Take this technique into a memory hand." : "Review the answers, then try the technique again."}>
  {#snippet customExercise(context)}
    {#key context.action}
      {#if context.action === cashWinnerAction}
        <CashWinner initialSeed={context.seed} nextSeed={services.nextSeed} onBack={context.onBack} {haptics}
          best={bests[cashWinnerAction]} onComplete={score => saveBest(cashWinnerAction, score)} />
      {:else if context.action === heartsMemoryAction}
        <HeartsMemoryChallenge initialSeed={context.seed} nextSeed={services.nextSeed} onBack={context.onBack} {haptics}
          best={bests[heartsMemoryAction]} onComplete={score => saveBest(heartsMemoryAction, score)} />
      {:else if isMemoryChallengeAction(context.action)}
        {@const action = context.action}
        <MemoryChallenge {action} {haptics} records={records[action]} onRecords={next => saveRecords(action, next)}
          initialSeed={context.seed} nextSeed={services.nextSeed} onBack={context.onBack} />
      {:else if memorySkills.some(skill => skill.action === context.action)}
        <MemorySkill action={context.action as MemorySkillAction} {haptics} onBack={context.onBack} onComplete={context.onComplete} />
      {:else}
        {@const hand = cardCountingExercises.find(entry => entry.action === context.action)}
        {#if hand}<MemoryHand exercise={hand.action} title={hand.title} initialSeed={context.seed} nextSeed={services.nextSeed} onBack={context.onBack} {haptics}
          onOpenTechnique={context.onOpenExercise} />{/if}
      {/if}
    {/key}
  {/snippet}
</GameLearning>
