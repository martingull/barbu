<script lang="ts">
  import { untrack } from "svelte";
  import CardChoiceHand from "../../components/CardChoiceHand.svelte";
  import GameResult from "../../components/GameResult.svelte";
  import TablePlaySurface from "../../components/TablePlaySurface.svelte";
  import { advanceHeartsMemory, answerHeartsMemory, heartsMemoryAction, heartsMemoryAnswer, heartsMemoryVoid, heartsMemoryEvidence,
    heartsMemoryLength, heartsMemoryOpponents, startHeartsMemory } from "../../domain/heartsMemoryChallenge";
  import { heartsPoints } from "../../domain/heartsRules";
  import { trickWinner } from "../../domain/trickTakingRules";
  import { memoryChallenges } from "../../games/cardCounting";
  import { scoreSeatLabel } from "../../presentation/scorePresentation";
  import ChallengeTrick from "./ChallengeTrick.svelte";
  import { heartsMemoryCopy } from "./heartsMemoryPresentation";
  import type { HapticFeedback } from "../hapticFeedback";

  let { initialSeed, nextSeed, best, onBack, onComplete, haptics }: {
    initialSeed: number; nextSeed: () => number; best?: number; onBack: () => void; onComplete: (score: number) => void;
    haptics: HapticFeedback;
  } = $props();
  const { title, ruleset } = memoryChallenges[heartsMemoryAction];
  let run = $state.raw(untrack(() => startHeartsMemory(initialSeed)));
  let replay = $state(0);
  let position = $derived(run.rounds[run.round]);
  let copy = $derived(heartsMemoryCopy(position));
  let reviewing = $derived(run.phase === "review");
  let finished = $derived(run.phase === "complete");
  let shownTrick = $derived(reviewing ? replay : run.observation);
  let shown = $derived(position.tricks[shownTrick]);
  let correctChoice = $derived(reviewing ? heartsMemoryAnswer(position) : undefined);
  let answer = $derived(reviewing ? run.answers.at(-1) : undefined);
  let decision = $derived(position.kind === "moon" && (run.phase === "choose" || (reviewing && replay === 2)));
  let playedCard = $derived(position.hands.You.find(card => card.id === answer?.choice));
  let cards = $derived(decision && position.kind === "moon"
    ? playedCard ? [...position.decisionTrick, { seat: "You" as const, card: playedCard }] : position.decisionTrick
    : shown?.cards ?? []);
  let evidence = $derived.by(() => {
    if (!reviewing) return [];
    if (position.kind === "moon") return cards.filter(play => heartsPoints(play.card) > 0).map(play => play.card.id);
    const clue = heartsMemoryEvidence(position) ?? (position.kind === "last-heart" ? heartsMemoryVoid(position)?.play : undefined);
    return clue ? [clue.card.id] : [];
  });
  let score = $derived(run.answers.filter(answer => answer.correct).length);

  function advance() {
    const next = advanceHeartsMemory(run);
    if (run.phase === "review" && next.phase === "complete") onComplete(score);
    run = next;
  }

  function choose(choice: string) {
    const next = answerHeartsMemory(run, choice);
    if (next === run) return;
    replay = position.kind === "safe-suit" ? heartsMemoryVoid(position)!.index : 0;
    run = next;
    haptics.emit(next.answers.at(-1)?.correct ? "success" : "play");
  }
</script>

<TablePlaySurface {title} flowLayout showTable={false} surfaceClassName="counting-surface hearts-memory"
  mode={finished ? "result" : "play"} ariaLabel="Dodge the points challenge" statusLabel={finished ? "Solved" : "Round"}
  statusValue={`${finished ? score : run.round + 1} / ${heartsMemoryLength}`} tableCards={[]}
  tableAriaLabel="Dodge the points table" panelAriaLabel="Dodge the points game" {onBack}>
  {#snippet panel()}
    {#if finished}
      <section class="result" aria-label="Dodge the points result">
        <GameResult game={title} title={score === heartsMemoryLength ? "Good table reading" : "Challenge complete"}
          summary={`${score} of ${heartsMemoryLength} rounds solved. Personal best: ${best ?? score} of ${heartsMemoryLength}.`} />
        <div class="choices" aria-label="Round results">
          {#each run.answers as answer, i}
            <span class:correct={answer.correct} aria-label={`Round ${i + 1}: ${answer.correct ? "solved" : "missed"}`}>{i + 1}</span>
          {/each}
        </div>
      </section>
      <div class="action-row">
        <button class="secondary-action" type="button" onclick={onBack}>Table</button>
        <button class="primary-action" type="button" onclick={() => { run = startHeartsMemory(nextSeed()); }}>Play again</button>
      </div>
    {:else}
      <div class="context"><strong>{ruleset} · No trumps</strong><span>{copy.subject}</span></div>
      <p class="clue">{copy.clue}</p>
      <ChallengeTrick label="Dodge the points cards" {cards} hidden={run.phase === "choose" && !decision}
        heading={decision ? reviewing ? "Your play" : "Last heart" : run.phase === "choose" ? "Tricks hidden"
          : `${reviewing ? "Review" : "Watch"}: trick ${shownTrick + 1} of 2`}
        winner={reviewing && position.kind === "moon" ? trickWinner(cards)?.seat : undefined} {evidence} />
      <div class="feedback" aria-live="polite">
        {#if reviewing}
          <strong>{answer?.correct ? "Correct" : "Not quite"}</strong><p>{copy.explanation}</p>
        {:else}
          <strong>{run.phase === "watch" ? copy.watch : copy.question}</strong>
          {#if run.phase === "choose" && (position.kind === "queen" || position.kind === "last-heart")}
            <p>Lose a risky trick, or shed a high card if the trick is clean.</p>
          {/if}
        {/if}
      </div>
      {#if reviewing}
        <div class="replay" role="group" aria-label="Replay evidence">
          {#each position.kind === "moon" ? ["First trick", "Second trick", "Your play"] : ["First trick", "Second trick"] as label, i}
            <button class="secondary-action" type="button" aria-pressed={replay === i} onclick={() => { replay = i; }}>{label}</button>
          {/each}
        </div>
      {/if}
      {#if position.kind === "void" && run.phase !== "watch"}
        <div class="choices" role="group" aria-label="Possible players">
          {#each heartsMemoryOpponents as seat}
            <button class="secondary-action" class:correct={seat === correctChoice} class:missed={seat === answer?.choice && !answer.correct}
              type="button" disabled={reviewing} onclick={() => choose(seat)}>{scoreSeatLabel(seat)}</button>
          {/each}
        </div>
      {:else if position.kind !== "void"}
        <CardChoiceHand cards={position.hands.You} ariaLabel={position.kind === "moon" ? "Your reply" : "Possible leads"} className="hearts-memory-hand" cardClassName="hearts-memory-card"
          readonly={run.phase !== "choose"} getCardClasses={card => ({
            "correct": card.id === correctChoice, "missed": card.id === answer?.choice && !answer.correct
          })} onSelect={card => choose(card.id)} />
      {/if}
      <div class="action-row">
        <button class="secondary-action" type="button" onclick={onBack}>Table</button>
        {#if run.phase === "watch"}
          <button class="primary-action" type="button" onclick={advance}>{run.observation === 0 ? "Next trick" : "Answer from memory"}</button>
        {:else if reviewing}
          <button class="primary-action" type="button" onclick={advance}>{run.round + 1 === heartsMemoryLength ? "Results" : "Next round"}</button>
        {/if}
      </div>
    {/if}
  {/snippet}
</TablePlaySurface>

<style>
  p { margin: 0; line-height: 1.25; }
  .context { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 4px 10px; font-size: .8rem; }
  .clue { font-size: .8rem; color: #ecf3e6; }
  .feedback { display: grid; gap: 4px; align-content: start; min-height: 62px; }
  .feedback strong { color: #f5f1cf; font-size: .92rem; }
  .feedback p { font-size: .81rem; }
  .choices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  .choices button, .replay button { min-height: 44px; padding-inline: 5px; }
  .replay { display: flex; justify-content: center; gap: 8px; }
  .replay button[aria-pressed="true"], .choices .correct { background: #e7c766; border-color: #e7c766; color: #18332a; }
  .choices button:disabled { opacity: 1; }
  .choices .missed { border-color: #ffac9b; }
  :global(.hearts-memory-hand) { display: flex; justify-content: center; gap: 8px; }
  :global(.hearts-memory-card) { width: 56px; height: 79px; padding: 0; border: 1px solid transparent; border-radius: 4px; background: transparent; }
  :global(button.hearts-memory-card) { cursor: pointer; border-color: #829587; }
  :global(.hearts-memory-card.correct) { outline: 2px solid #e7c766; outline-offset: 2px; }
  :global(.hearts-memory-card.missed) { outline: 2px solid #ffac9b; outline-offset: 2px; }
  :global(.hearts-memory-card .card-face) { width: 100%; height: auto; aspect-ratio: 5/7; }
  :global(.app-shell.fixed-play-screen .table-play-surface.hearts-memory.flow-play.compact-play.table-hidden .table-play-panel) { justify-content: flex-start; }
  :global(.app-shell.fixed-play-screen .table-play-surface.hearts-memory.compact-result.table-hidden),
  :global(.app-shell.fixed-play-screen .table-play-surface.hearts-memory.compact-result.table-hidden .table-play-panel) { flex: 1 0 auto; }
  :global(.app-shell.fixed-play-screen .table-play-surface.hearts-memory.compact-result.table-hidden .action-row) { margin-top: auto; }
  .result { display: grid; gap: 12px; }
  .result .choices { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  .result .choices span { display: grid; place-items: center; padding: 6px; border: 1px solid #a3857c; border-radius: 4px; }
  @media (max-height: 640px) {
    :global(.app-shell.fixed-play-screen .table-play-surface.hearts-memory.flow-play.compact-play .table-play-panel) { gap: 6px; }
  }
</style>
