<script lang="ts">
  import { untrack } from "svelte";
  import TablePlaySurface from "../../components/TablePlaySurface.svelte";
  import CardChoiceHand from "../../components/CardChoiceHand.svelte";
  import ExerciseFeedback from "../../components/ExerciseFeedback.svelte";
  import { startMemoryHand, transitionMemoryHand, memoryHandQuestion, memoryCheckpointQuestion, memoryHandDefinitions, type MemoryHandEvent } from "../../domain/cardCountingSession";
  import { memoryAnswerCorrect, type MemoryExercise } from "../../domain/cardCountingQuestions";
  import { contractScoreMeta } from "../../domain/contractScoring";
  import { formatCardLabel } from "../../presentation/cardDisplay";
  import { partnershipTrickCounts } from "../../domain/trickTakingScore";
  import { whistTrickFeedback } from "../whist/whistPresentation";
  import { heartsTrickFeedback } from "../hearts/heartsPresentation";
  import { fullHandTrickFeedback } from "../barbu/barbuPresentation";
  import { memoryPresentation, memoryQuestionHeading, memoryAnswerText, memoryEvidence, memoryCheckReview, memoryApplicationResult, memoryResult, suitNames } from "./countingPresentation";
  import type { MemorySkillAction } from "../../lessons/card-counting/skills";
  import MemoryPrompt from "./MemoryPrompt.svelte";
  import CountingResult from "./CountingResult.svelte";
  import type { HapticFeedback } from "../hapticFeedback";

  let { exercise, title, initialSeed, nextSeed, onBack, onOpenTechnique, haptics }: {
    exercise: MemoryExercise; title: string; initialSeed: number; nextSeed: () => number; onBack: () => void;
    onOpenTechnique?: (action: MemorySkillAction) => void; haptics: HapticFeedback;
  } = $props();
  let session = $state(untrack(() => startMemoryHand(exercise, initialSeed)));
  let selected = $state("");
  let error = $state("");
  let lastTap = { id: "", at: 0 };
  let hand = $derived(session.fullHand);
  let complete = $derived(hand.status === "complete");
  let review = $derived(session.fullHandReviewTrickCount ? hand.completedTricks[session.fullHandReviewTrickCount - 1] : undefined);
  let question = $derived(memoryHandQuestion(session));
  let checkpoint = $derived(memoryCheckpointQuestion(session));
  let evidence = $derived(question ? memoryEvidence(session.exercise, question, hand.completedTricks.map(trick => trick.cards)) : null);
  let presentation = $derived(memoryPresentation[session.exercise]);
  let definition = $derived(memoryHandDefinitions[session.exercise]);
  let meta = $derived(contractScoreMeta(hand.contract));
  let partnership = $derived(hand.contract === "Whist");
  let tricks = $derived(partnershipTrickCounts(hand.completedTricks));
  let result = $derived(memoryResult(session));
  let applicationResult = $derived(complete ? memoryApplicationResult(session.reviews) : undefined);
  let feedback = $derived(review ? partnership ? whistTrickFeedback(review)
    : hand.contract === "Hearts" ? heartsTrickFeedback(review, hand) : fullHandTrickFeedback(review, hand) : "");
  let danger = $derived(session.exercise === "danger-count");
  let focus = $derived(session.winnerFocus && suitNames[session.winnerFocus]);
  let checkpointTip = $derived(checkpoint?.kind === "winner_notice" || checkpoint?.kind === "winner_track" ? `Think back to the high ${focus} already played.`
    : checkpoint?.kind === "winner_apply" ? `Check what can beat ${formatCardLabel(checkpoint.targetCard)} in its suit.`
    : checkpoint?.kind === "void_spotter" ? "Think back to who played off suit."
    : checkpoint ? "Remember these cards before the memory check." : "");
  function clear() { selected = error = ""; lastTap = { id: "", at: 0 }; }
  function change(event: MemoryHandEvent) {
    try {
      const next = transitionMemoryHand(session, event);
      if (next === session) return;
      const previousAnswer = session.answer;
      session = next;
      clear();
      if (event.type === "play-card") haptics.emit("play");
      else if (event.type === "answer" && next.answer !== previousAnswer) haptics.emit("selection");
      else if (event.type === "check" && question) haptics.emit(memoryAnswerCorrect(question, next.answer) ? "success" : "play");
    } catch (cause) { error = cause instanceof Error ? cause.message : "That card could not be played."; }
  }
  function select(id: string) {
    if (complete || review || !hand.playerHand.some(card => card.id === id)) return;
    const at = Date.now();
    const doubleTap = id === lastTap.id && at - lastTap.at < 450;
    const changed = id !== selected;
    selected = id; lastTap = { id, at };
    if (doubleTap) change({ type: "play-card", cardId: id });
    else if (changed && hand.legalCardIds.includes(id)) haptics.emit("selection");
  }
</script>

<TablePlaySurface flowLayout stableFeedback={!question} surfaceClassName="counting-surface compact-feedback" mode={complete ? "result" : "play"}
  ariaLabel={`${hand.contract} full hand`} {title} eyebrow="Card Counting I"
  statusLabel={presentation.game} statusValue={`${hand.completedTricks.length} / 13 tricks`}
  tableAriaLabel={`${hand.contract} hand table`} tableCards={review?.cards ?? hand.currentTrick}
  showTable={!complete && !question} pendingBySeat={!review && hand.currentPlayer === "You" ? { You: "You" } : {}}
  winningCardId={review && !question ? review.cards.find(play => play.seat === review.winner)?.card.id : undefined}
  panelAriaLabel={`${hand.contract} hand decision`} {onBack} onSurfaceClick={review && !question && !checkpoint ? () => change({ type: "next" }) : undefined}>
  {#snippet summary()}
    {#if !complete}
      <div class="full-hand-summary grouped-play-summary" aria-label={`${hand.contract} hand score`}>
        <div class="full-hand-summary-row current-hand" class:whist-hand-summary={partnership}>
          <div><span>{partnership ? "Your side" : "Tricks played"}</span><strong>{partnership ? tricks.playerSide : hand.completedTricks.length}</strong></div>
          <div><span>{partnership ? "Opponents" : "Track"}</span><strong>{partnership ? tricks.opponentSide : danger ? "Queens" : "Hearts"}</strong></div>
          <div><span>Memory</span><strong>{session.clean} / {session.attempts}</strong></div>
          {#if partnership && hand.whistTurnedTrump}<div><span>Trump</span><strong>{formatCardLabel(hand.whistTurnedTrump)}</strong></div>{/if}
        </div>
      </div>
    {/if}
  {/snippet}
  {#snippet panel()}
    {#if complete}
      <CountingResult label={`${title} intermission`} title={result.title} summary={result.summary}
        clean={session.clean} attempts={session.attempts} scoreLabel={result.scoreLabel} score={result.score}
        reviews={session.reviews.map(check => memoryCheckReview(exercise, check))} coaching={applicationResult} {onOpenTechnique} />
    {:else if question}
      <MemoryPrompt {question} answer={session.answer} checked={session.checked} labels={{ ...presentation, seen: evidence!.label }}
        heading={memoryQuestionHeading(question, danger)}
        caption={session.applying ? "Apply the clue" : `Memory check ${Math.min(session.attempts + Number(!session.checked), definition.checkpoints.length)} of ${definition.checkpoints.length}`}
        feedback={`${memoryAnswerCorrect(question, session.answer) ? "Correct. " : ""}${memoryAnswerText(question, danger)}`}
        cards={evidence!.cards} captions={evidence!.captions} onAnswer={answer => change({ type: "answer", answer })} />
    {:else if review}
      <ExerciseFeedback reserveSpace eyebrow="Trick complete" title="Read the table" outcome={feedback}
        warning={meta.kind === "avoidance" && review.outcome === "captured_penalty"}
        explanation={checkpointTip} />
      <CardChoiceHand cards={hand.playerHand} ariaLabel={`Your remaining ${hand.contract} hand`} className="hand full-hand-cards"
        cardClassName="card hand-card full-hand-card" readonly onSelect={() => {}} />
    {:else}
      <ExerciseFeedback reserveSpace eyebrow={focus ? `Track ${focus}` : "Your turn"} title="Choose your card" result={hand.prompt} {error} />
      <CardChoiceHand cards={hand.playerHand} ariaLabel={`Your ${hand.contract} hand`} className="hand full-hand-cards"
        cardClassName="card hand-card full-hand-card" isPressed={card => selected === card.id} onSelect={card => select(card.id)}
        getCardClasses={card => ({ heart: card.suit === "H", legal: hand.legalCardIds.includes(card.id), illegal: !hand.legalCardIds.includes(card.id), selected: selected === card.id })} />
    {/if}
    {#if error && (review || complete)}<p class="outcome warning" role="alert">{error}</p>{/if}
    <div class="action-row">
      <button class="secondary-action" onclick={onBack} type="button">Table</button>
      {#if complete}
        <button class="secondary-action" onclick={() => change({ type: "replay" })} type="button">Replay</button>
        <button class="primary-action" onclick={() => { session = startMemoryHand(exercise, nextSeed()); clear(); }} type="button">Next hand</button>
      {:else if question && !session.checked}
        <button class="primary-action" disabled={session.answer === null} onclick={() => change({ type: "check" })} type="button">{session.applying ? "Check decision" : "Check memory"}</button>
      {:else if review}
        <button class="primary-action" onclick={() => change({ type: "next" })} type="button">{checkpoint && !question ? "Answer memory"
          : session.application && !session.applying && session.checked ? "Use the clue" : "Next trick"}</button>
      {:else}
        <button class="primary-action" disabled={!hand.legalCardIds.includes(selected)} onclick={() => change({ type: "play-card", cardId: selected })} type="button">Play card</button>
      {/if}
    </div>
  {/snippet}
</TablePlaySurface>
