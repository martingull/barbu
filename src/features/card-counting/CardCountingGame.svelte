<script lang="ts">
  import GameLearning from "../GameLearning.svelte";
  import { cardCountingDef, cardCountingExercises, memoryChallenges } from "../../games/cardCounting";
  import type { FeatureServices } from "../featureServices";
  import type { PracticeEntry, TableMode } from "../../games/tableFactory";
  import MemoryHand from "./MemoryHand.svelte";
  import MemorySkill from "./MemorySkill.svelte";
  import MemoryChallenge from "./MemoryChallenge.svelte";
  import MemoryChallengeTile from "./MemoryChallengeTile.svelte";
  import CountingExerciseTile from "./CountingExerciseTile.svelte";
  import { countChallengeAction, isMemoryChallengeAction, memoryChallengeAction, voidChallengeAction, type MemoryChallengeAction, type MemoryChallengeRecords } from "../../domain/cardMemoryChallenge";
  import { createMemoryChallengeStore } from "../../persistence/cardMemoryChallengeSave";
  import { memorySkills, type MemorySkillAction } from "../../lessons/card-counting/skills";
  let { ...services }: FeatureServices = $props();
  let tab = $state<TableMode>("learn");
  const storage = () => typeof localStorage === "undefined" ? undefined : localStorage;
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
  {:else}
    <CountingExerciseTile {entry} {onOpen} />
  {/if}
{/snippet}

<GameLearning {...services} definition={cardCountingDef} gameName="Card Counting" {tab} resources={[]} embeddedTable
  {activityEntry}
  onTab={next => { tab = next; }}
  loadExercise={(action, seed) => {
    if (!isMemoryChallengeAction(action) && !cardCountingExercises.some(exercise => exercise.action === action) && !memorySkills.some(skill => skill.action === action)) throw Error("Unknown memory exercise.");
    return { seed: seed() };
  }} exerciseTitle={action => isMemoryChallengeAction(action) ? memoryChallenges[action].title : memorySkills.find(skill => skill.action === action)?.title ?? cardCountingExercises.find(exercise => exercise.action === action)?.title ?? "Memory"}
  drillTitle={() => "Memory"} resultMessage={(clean) => clean ? "Take this technique into a memory hand." : "Review the answers, then try the technique again."}>
  {#snippet customExercise(context)}
    {#key context.action}
      {#if isMemoryChallengeAction(context.action)}
        {@const action = context.action}
        <MemoryChallenge {action} records={records[action]} onRecords={next => saveRecords(action, next)}
          initialSeed={context.seed} nextSeed={services.nextSeed} onBack={context.onBack} />
      {:else if memorySkills.some(skill => skill.action === context.action)}
        <MemorySkill action={context.action as MemorySkillAction} onBack={context.onBack} onComplete={context.onComplete} />
      {:else}
        {@const hand = cardCountingExercises.find(entry => entry.action === context.action)}
        {#if hand}<MemoryHand exercise={hand.action} title={hand.title} initialSeed={context.seed} nextSeed={services.nextSeed} onBack={context.onBack}
          onSpotVoid={context.onOpenExercise ? () => context.onOpenExercise?.("find-voids") : undefined} />{/if}
      {/if}
    {/key}
  {/snippet}
</GameLearning>
