<script lang="ts">
  import GameLearning from "../GameLearning.svelte";
  import { cardCountingDef, cardCountingExercises, memoryChallenges } from "../../games/cardCounting";
  import type { FeatureServices } from "../featureServices";
  import type { PracticeEntry, TableMode } from "../../games/tableFactory";
  import MemoryHand from "./MemoryHand.svelte";
  import MemorySkill from "./MemorySkill.svelte";
  import MemoryChallenge from "./MemoryChallenge.svelte";
  import CashWinner from "./CashWinner.svelte";
  import MemoryChallengeTile from "./MemoryChallengeTile.svelte";
  import CountingExerciseTile from "./CountingExerciseTile.svelte";
  import { countChallengeAction, isMemoryChallengeAction, memoryChallengeAction, voidChallengeAction, type MemoryChallengeAction, type MemoryChallengeRecords } from "../../domain/cardMemoryChallenge";
  import { createMemoryChallengeStore } from "../../persistence/cardMemoryChallengeSave";
  import { createSaveStore } from "../../persistence/saveStore";
  import { cashWinnerAction, cashWinnerLength } from "../../domain/cashWinner";
  import { memorySkills, type MemorySkillAction } from "../../lessons/card-counting/skills";
  let { ...services }: FeatureServices = $props();
  let tab = $state<TableMode>("learn");
  const storage = () => typeof localStorage === "undefined" ? undefined : localStorage;
  const cashWinnerStore = createSaveStore("barbu.cashWinnerBest.v3", value => {
    const best = (value as { best?: unknown } | null)?.best;
    return typeof best === "number" && Number.isInteger(best) && best >= 0 && best <= cashWinnerLength ? { best } : null;
  }, storage);
  let cashBest = $state(cashWinnerStore.load()?.best);
  function saveCashBest(score: number) {
    cashBest = Math.max(cashBest ?? 0, score);
    try { cashWinnerStore.write({ best: cashBest }); } catch { /* The best stays visible for this visit. */ }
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
    <MemoryChallengeTile action={entry.action} title={entry.title} summary={entry.summary} records={records[entry.action]} {onOpen} />
  {:else if entry.action === cashWinnerAction}
    <MemoryChallengeTile action={cashWinnerAction} title={entry.title} summary={entry.summary} best={cashBest} {onOpen} />
  {:else}
    <CountingExerciseTile {entry} {onOpen} />
  {/if}
{/snippet}

<GameLearning {...services} definition={cardCountingDef} gameName="Card Counting" {tab} resources={[]} embeddedTable
  {activityEntry}
  onTab={next => { tab = next; }}
  loadExercise={(action, seed) => {
    if (action !== cashWinnerAction && !isMemoryChallengeAction(action) && !cardCountingExercises.some(exercise => exercise.action === action) && !memorySkills.some(skill => skill.action === action)) throw Error("Unknown memory exercise.");
    return { seed: seed() };
  }} exerciseTitle={action => action === cashWinnerAction || isMemoryChallengeAction(action) ? memoryChallenges[action].title : memorySkills.find(skill => skill.action === action)?.title ?? cardCountingExercises.find(exercise => exercise.action === action)?.title ?? "Memory"}
  drillTitle={() => "Memory"} resultMessage={(clean) => clean ? "Take this technique into a memory hand." : "Review the answers, then try the technique again."}>
  {#snippet customExercise(context)}
    {#key context.action}
      {#if context.action === cashWinnerAction}
        <CashWinner initialSeed={context.seed} nextSeed={services.nextSeed} onBack={context.onBack} best={cashBest} onComplete={saveCashBest} />
      {:else if isMemoryChallengeAction(context.action)}
        {@const action = context.action}
        <MemoryChallenge {action} records={records[action]} onRecords={next => saveRecords(action, next)}
          initialSeed={context.seed} nextSeed={services.nextSeed} onBack={context.onBack} />
      {:else if memorySkills.some(skill => skill.action === context.action)}
        <MemorySkill action={context.action as MemorySkillAction} onBack={context.onBack} onComplete={context.onComplete} />
      {:else}
        {@const hand = cardCountingExercises.find(entry => entry.action === context.action)}
        {#if hand}<MemoryHand exercise={hand.action} title={hand.title} initialSeed={context.seed} nextSeed={services.nextSeed} onBack={context.onBack}
          onOpenTechnique={context.onOpenExercise} />{/if}
      {/if}
    {/key}
  {/snippet}
</GameLearning>
