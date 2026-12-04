<script lang="ts">
  import TablePlaySurface from "../../components/TablePlaySurface.svelte";
  import CardChoiceHand from "../../components/CardChoiceHand.svelte";
  import ExerciseFeedback from "../../components/ExerciseFeedback.svelte";
  import GameResult from "../../components/GameResult.svelte";
  import GuidedHandActions from "../../components/GuidedHandActions.svelte";
  import BarbuGuidedRecap from "./BarbuGuidedRecap.svelte";
  import IndependentHandReview from "../../components/IndependentHandReview.svelte";
  import { barbuCompletedDecisions } from "../../domain/barbuDecisionReview";
  import { guidedLessonRecommendation } from "../guidedHandFeature";
  import { barbuDef } from "../../games/barbu";
  import { barbuLearningPosition } from "../../domain/barbuLearning";
  import { barbuGuidance, barbuGuidedReview, barbuHandSuggestion } from "./barbuGuidance";
  import BarbuSessionResult from "./BarbuSessionResult.svelte";
  import BarbuProgressionResult from "./BarbuProgressionResult.svelte";
  import { autoAdvanceReview } from "../../presentation/trickPlayback";
  import { opponentProfilePresentation } from "../../presentation/opponentProfiles";
  import type { MatchMilestone } from "../../domain/matchRecords";
  import type { FullHandState } from "../../domain/types";
  import type { GuidedHandRecommendation } from "../../presentation/guidedLearning";
  import { barbuSessionComplete, barbuSeatTotals, barbuHandResult, type BarbuSession } from "../../domain/barbuSession";
  import { fullHandContracts } from "../../domain/contractRegistry";
  import { contractScoreMeta } from "../../domain/contractScoring";
  import { formatSignedScore, scoreSeats, scoreSeatRunLabel } from "../../presentation/scorePresentation";
  import { noLastTwoPhaseLabel, noLastTwoPhaseValue, fullHandTrickFeedback, fullHandResultHeading,
    fullHandResultText, fullHandBestTrickLabel, fullHandWorstTrickLabel, formatHandValue } from "./barbuPresentation";

  let { hand, session, reviewCount = 0, selectedCardId = "", error = "", dealing = false, guided = false, automatic = false, milestone, completedChallenges = [],
    onBack, onSelect, onPlay, onNextTrick, onNextHand, onReplay, onReplayWeakest, onNewGame, recommendation, onReviewLesson }: {
    hand: FullHandState; session?: BarbuSession; reviewCount?: number; selectedCardId?: string; error?: string; dealing?: boolean; guided?: boolean;
    automatic?: boolean; milestone?: MatchMilestone; completedChallenges?: string[];
    onBack: () => void; onSelect: (cardId: string) => void; onPlay: () => void; onNextTrick: () => void;
    onNextHand: () => void; onReplay: () => void; onReplayWeakest?: () => void; onNewGame?: () => void;
    recommendation?: GuidedHandRecommendation;
    onReviewLesson?: (action: string) => void;
  } = $props();
  let complete = $derived(hand.status === "complete");
  let decisions = $derived(guided && complete ? barbuCompletedDecisions(hand) : []);
  let runComplete = $derived(session ? barbuSessionComplete(session) : false);
  let scores = $derived(barbuSeatTotals(session?.results ?? []));
  let meta = $derived(contractScoreMeta(hand.contract));
  let review = $derived(!complete && reviewCount > 0 ? hand.completedTricks[reviewCount - 1] : undefined);
  let tableCards = $derived(review?.cards ?? (hand.currentTrick.length ? hand.currentTrick
    : complete ? hand.completedTricks.at(-1)?.cards ?? [] : []));
  let winningCardId = $derived(review?.cards.find(play => play.seat === review?.winner)?.card.id);
  let legal = $derived(new Set(hand.legalCardIds));
  let position = $derived(barbuLearningPosition(hand));
  let guidance = $derived(guided ? barbuGuidance(position, selectedCardId) : null);
  let guidedReview = $derived(guided && review ? barbuGuidedReview(position, reviewCount) : null);
  let statusLabel = $derived(runComplete ? "Game complete" : session
    ? `Contract ${fullHandContracts.indexOf(hand.contract) + 1} of ${fullHandContracts.length}`
    : complete ? "Complete" : `Trick ${hand.trickNumber}`);
</script>

<TablePlaySurface flowLayout stableFeedback surfaceClassName={guided ? "" : session ? "compact-feedback barbu-session-surface" : "compact-feedback"} mode={complete ? "result" : "play"} ariaLabel={`${hand.contract} full hand`}
  title={`${guided ? "Guided " : ""}${hand.contract}${guided ? "" : " hand"}`} eyebrow={session ? `Play Barbu · ${opponentProfilePresentation(session.opponentProfile).difficulty}` : "Contract hand"} {statusLabel}
  statusValue={formatHandValue(hand.playerPenalty, hand.contract)} tableAriaLabel={`${hand.contract} hand table`}
  {tableCards} showTable={!complete} animateCards={!guided} {winningCardId}
  pendingBySeat={!review && !complete && hand.currentTrick.length < 4 && hand.currentPlayer === "You" ? { You: "You" } : {}}
  panelAriaLabel={`${hand.contract} hand decision`} {onBack} onSurfaceClick={review ? onNextTrick : undefined}>
  {#snippet summary()}
    {#if !runComplete}
      <div class="full-hand-summary grouped-play-summary" aria-label={`${hand.contract} hand score`}>
        <div class:no-last-two={hand.contract === "No Last Two"} class="full-hand-summary-row current-hand" aria-label="Current hand">
          <span class="summary-row-label">Current hand</span>
          <div><span>{meta.playerValueLabel}</span><strong>{hand.playerPenalty}</strong></div>
          <div><span>{meta.inPlayLabel}</span><strong>{hand.totalPenalty} / {meta.totalValue}</strong></div>
          <div><span>Tricks</span><strong>{hand.completedTricks.length} / 13</strong></div>
          {#if hand.contract === "No Last Two"}
            <div><span>{noLastTwoPhaseLabel(hand)}</span><strong>{noLastTwoPhaseValue(hand)}</strong></div>
          {/if}
        </div>
        {#if session}
          <div class="full-hand-summary-row table-score" aria-label="Table scores">
            <span class="summary-row-label">Table scores</span>
            {#each scoreSeats as seat}<div><span>{scoreSeatRunLabel(seat)} score</span><strong>{formatSignedScore(scores[seat])}</strong></div>{/each}
          </div>
        {/if}
      </div>
    {:else}
      <div class="full-hand-summary compact-run-complete" aria-label={`${hand.contract} hand score`}>
        {#each scoreSeats as seat}<div><span>{scoreSeatRunLabel(seat)} score</span><strong>{formatSignedScore(scores[seat])}</strong></div>{/each}
      </div>
    {/if}
  {/snippet}
  {#snippet panel()}
    {#if complete}
      {#if runComplete && session}
        <BarbuSessionResult {session} {milestone} {completedChallenges} />
      {:else}
        <GameResult game={hand.contract} completion={null} title={guided ? "Guided hand complete" : fullHandResultHeading(hand)} summary={fullHandResultText(hand)} />
        {#if guided}<BarbuGuidedRecap {hand} {decisions} />{:else}
        <div class="full-hand-result-tricks" aria-label={`${hand.contract} key tricks`}>
          <div><span>{meta.bestLabel}</span><strong>{fullHandBestTrickLabel(hand)}</strong></div>
          <div><span>{meta.weakestLabel}</span><strong>{fullHandWorstTrickLabel(hand)}</strong></div>
        </div>
        {/if}
      {/if}
      {#if session && !guided && !runComplete}<BarbuProgressionResult {session} result={barbuHandResult(hand)} />{/if}
      {#if !guided && onReviewLesson}
        {#key hand.id}
          <IndependentHandReview loadReview={() => barbuCompletedDecisions(hand)}
            recommendationFor={review => {
              const suggestion = barbuHandSuggestion(hand.contract, review);
              return suggestion ? guidedLessonRecommendation(barbuDef.learnSteps, suggestion, onReviewLesson) : undefined;
            }}>
            {#snippet recap(review)}<BarbuGuidedRecap {hand} decisions={review} showScore={false} />{/snippet}
          </IndependentHandReview>
        {/key}
      {/if}
    {:else if review}
      {#if guided}
        <ExerciseFeedback coach="barbu" reserveSpace eyebrow="Trick complete" title="Why this trick ended this way"
          result={guidedReview?.winning} resultAriaLabel="Trick winner explained"
          explanation={guidedReview ? `${guidedReview.scoring} ${guidedReview.choice}` : ""} outcome={guidedReview?.next} />
      {:else}
      <ExerciseFeedback reserveSpace eyebrow="Trick complete" title="Read the table" outcome={fullHandTrickFeedback(review, hand)}
        warning={meta.kind === "avoidance" && review.outcome === "captured_penalty"} {error} />
      <CardChoiceHand cards={hand.playerHand} ariaLabel={`Your remaining ${hand.contract} hand`} className="hand full-hand-cards"
        cardClassName="card hand-card full-hand-card" readonly onSelect={() => {}} />
      {/if}
    {:else}
      <ExerciseFeedback coach={guided ? "barbu" : undefined} reserveSpace eyebrow="Your turn" title="Choose your card"
        result={guidance ? `Rule: ${guidance.rule}` : hand.prompt} explanation={guidance ? `Tactic: ${guidance.tip}` : ""} {error} />
      <CardChoiceHand cards={hand.playerHand} ariaLabel={`Your ${hand.contract} hand`} className="hand full-hand-cards"
        cardClassName="card hand-card full-hand-card"
        getCardClasses={card => ({ heart: card.suit === "H", legal: legal.has(card.id), illegal: !legal.has(card.id), selected: selectedCardId === card.id })}
        isPressed={card => selectedCardId === card.id} onSelect={card => onSelect(card.id)} />
    {/if}
    {#if error && (complete || review)}<p class="error" role="alert">{error}</p>{/if}
    {#if guided && complete}<GuidedHandActions {onReplay} {onBack} {recommendation} onIndependentPlay={onNextHand} />{:else}
    <div class="action-row">
      <button class="secondary-action" onclick={onBack} type="button">Table</button>
      {#if complete}
        {#if runComplete}
          <button class="secondary-action" onclick={onReplayWeakest} type="button">Replay weakest</button>
          <button class="primary-action" disabled={dealing} onclick={onNewGame} type="button">New game</button>
        {:else}
          <button class="secondary-action" onclick={onReplay} type="button">Replay</button>
          <button class="primary-action" disabled={dealing} onclick={onNextHand} type="button">{session ? "Next contract" : "Try another"}</button>
        {/if}
      {:else if review}
        <button class="primary-action" onclick={onNextTrick} type="button"
          use:autoAdvanceReview={{ automatic: Boolean(session) && !guided && automatic && !dealing && !error, key: `${hand.id}:${reviewCount}` }}>Next trick</button>
      {:else}
        <button class="primary-action" disabled={dealing || !legal.has(selectedCardId)} onclick={onPlay} type="button">Play card</button>
      {/if}
    </div>
    {/if}
  {/snippet}
</TablePlaySurface>
