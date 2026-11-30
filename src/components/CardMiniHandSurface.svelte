<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Card } from "../domain/types";
  import type { LearningCharacterId } from "../presentation/learningCharacters";
  import CardFace from "./CardFace.svelte";
  import ExerciseFeedback from "./ExerciseFeedback.svelte";
  import TablePlaySurface from "./TablePlaySurface.svelte";

  let { title, gameName, stage, boardLabel, cards, facts, prompt, message, error = "", coach, hand, actionLabel,
    disabled = false, onAction, onBack }: {
    title: string; gameName: string; stage: string; boardLabel: string; cards: Card[]; facts: [string, string][];
    prompt: string; message: string; error?: string; coach?: LearningCharacterId; hand: Snippet;
    actionLabel: string; disabled?: boolean; onAction: () => void; onBack: () => void;
  } = $props();
</script>
<TablePlaySurface {title} flowLayout stableFeedback useCustomTable ariaLabel={`${gameName} mini-hand`} statusLabel="Mini-hand" statusValue={stage}
  tableCards={[]} tableAriaLabel={boardLabel} panelAriaLabel={`${gameName} mini-hand decision`} {onBack}>
  {#snippet table()}
    <div class="position">
      <dl>{#each facts as [label, value]}<div><dt>{label}</dt><dd>{value}</dd></div>{/each}</dl>
      <strong>{boardLabel}</strong>
      <div class="cards" aria-label={boardLabel}>{#each cards as card}<div><CardFace {card} /></div>{/each}</div>
    </div>
  {/snippet}
  {#snippet panel()}
    <ExerciseFeedback {coach} reserveSpace eyebrow={gameName} title={prompt} result={message} {error} />
    {@render hand()}
    <div class="action-row"><button class="secondary-action" type="button" onclick={onBack}>Table</button>
      <button class="primary-action" type="button" onclick={onAction} {disabled}>{actionLabel}</button></div>
  {/snippet}
</TablePlaySurface>
<style>
  .position { height: 100%; min-height: 0; overflow-y: auto; background: #37694f; border-radius: 6px; padding: 8px 12px; box-sizing: border-box; }
  dl { display: flex; gap: 18px; margin: 0 0 8px; } dd { margin: 0; font-weight: 700; }
  dt, .position > strong { font-size: .75rem; color: #f4eed1; }
  .cards { display: flex; gap: 4px; margin-top: 4px; }
  .cards > div { width: min(18%, 52px); aspect-ratio: 500 / 726; }
</style>
