<script lang="ts">
  import TablePlaySurface from "../../components/TablePlaySurface.svelte";
  import BridgeTable from "./BridgeTable.svelte";
  import CardChoiceHand from "../../components/CardChoiceHand.svelte";
  import ExerciseFeedback from "../../components/ExerciseFeedback.svelte";
  import GameResult from "../../components/GameResult.svelte";
  import AchievementSummary from "../../components/AchievementSummary.svelte";
  import MatchMilestoneNotice from "../../components/MatchMilestoneNotice.svelte";
  import TableReaction from "../../components/TableReaction.svelte";
  import type { MatchMilestone } from "../../domain/matchRecords";
  import { bridgeBoardPerformance } from "../../domain/bridgeAchievements";
  import { bridgeBoardAchievements, bridgeBoardReaction, bridgeMilestonePresentation } from "./bridgeProgression";
  import { opponentProfilePresentation } from "../../presentation/opponentProfiles";
  import { autoAdvanceReview } from "../../presentation/trickPlayback";
  import GuidedHandActions from "../../components/GuidedHandActions.svelte";
  import type { GuidedHandRecommendation } from "../../presentation/guidedLearning";
  import BridgeGuidedRecap from "./BridgeGuidedRecap.svelte";
  import BridgeIndependentReview from "./BridgeIndependentReview.svelte";
  import type { BridgeBoardReview } from "../../domain/bridgeDecisionReview";
  import { bridgeLearningPosition } from "../../domain/bridgeLearning";
  import { bridgeGuidance, bridgeGuidedReview } from "./bridgeGuidance";
  import { bridgeSessionSettlement, type BridgeSession } from "../../domain/bridgeSession";
  import { bridgeDeclarerTrickCounts } from "../../domain/bridgeScoring";
  import { bridgeSideForSeat } from "../../domain/bridgeAuction";
  import { formatSignedScore } from "../../presentation/scorePresentation";
  import { bridgeActiveHand, bridgeSeatLabel, bridgeResultCopy, bridgeReviewFeedback } from "./bridgePresentation";
  let { session, selectedCardId, error, dealing, guided = false, automatic = false, milestone, completedChallenges = [], onBack, onSelect, onPlay, onNextTrick, onNextHand, onReplay, recommendation, boardReview, onReviewLesson }: {
    automatic?: boolean; milestone?: MatchMilestone; completedChallenges?: readonly string[];
    session: BridgeSession; selectedCardId: string; error: string; dealing: boolean; guided?: boolean;
    onBack: () => void; onSelect: (id: string) => void; onPlay: () => void;
    onNextTrick: () => void; onNextHand: () => void; onReplay: () => void;
    recommendation?: GuidedHandRecommendation;
    boardReview?: BridgeBoardReview; onReviewLesson?: (action: string) => void;
  } = $props();
  let hand = $derived(session.fullHand);
  let contract = $derived(hand.bridgeContract!);
  let complete = $derived(hand.status === "complete");
  let active = $derived(bridgeActiveHand(hand));
  let legal = $derived(new Set(active.legalCardIds));
  let review = $derived(!complete && session.fullHandReviewTrickCount > 0
    ? hand.completedTricks[session.fullHandReviewTrickCount - 1] : undefined);
  let tableCards = $derived(review?.cards ?? (hand.currentTrick.length ? hand.currentTrick : complete ? hand.completedTricks.at(-1)?.cards ?? [] : []));
  let winningCardId = $derived(review?.cards.find(play => play.seat === review?.winner)?.card.id);
  let opponent = $derived(opponentProfilePresentation(hand.opponentProfile));
  let performance = $derived(bridgeBoardPerformance(session));
  let pending = $derived(!review && !complete ? hand.currentPlayer === "You" ? { You: "You" }
    : hand.currentPlayer === "Tutor" ? { Tutor: "Dummy" } : {} : {});
  let tricks = $derived(bridgeDeclarerTrickCounts(hand));
  let settlement = $derived(bridgeSessionSettlement(session));
  let result = $derived(bridgeResultCopy(hand, settlement.scores));
  let ledSuit = $derived(hand.currentTrick[0]?.card.suit);
  const suitNames = { C: "Clubs", D: "Diamonds", H: "Hearts", S: "Spades" };
  let prompt = $derived(ledSuit ? `Led: ${suitNames[ledSuit]}. Follow suit if you can.`
    : hand.completedTricks.length === 0 ? "Make the opening lead." : "Lead any card.");
  let activeLabel = $derived(`${bridgeSeatLabel(active.isDummyTurn ? active.dummySeat : "You")} · ${active.isDummyTurn || active.dummySeat === "You" ? "Dummy" : active.declares ? "Declarer" : "Defender"}`);
  let guidance = $derived(guided ? bridgeGuidance(bridgeLearningPosition(hand), selectedCardId) : null);
  let guidedReview = $derived(guided && review ? bridgeGuidedReview(hand.completedTricks.slice(0, session.fullHandReviewTrickCount), contract) : null);
</script>

<TablePlaySurface flowLayout stableFeedback mode={complete ? "result" : "play"} ariaLabel="Bridge full hand"
  title={guided ? "Guided Bridge" : "Bridge hand"} eyebrow="Play Bridge" statusLabel={complete ? `Board ${hand.bridgeBoardNumber ?? session.results.length + 1}` : guided ? "Contract" : `Contract · ${opponent.difficulty}`} statusValue={contract.label}
  tableAriaLabel="Bridge hand table" pendingBySeat={pending} surfaceClassName={guided ? "bridge-play-surface" : "bridge-play-surface compact-feedback"}
  showTable={!complete} {tableCards} tableVariant="bridge" panelAriaLabel="Bridge hand decision"
  {onBack} onSurfaceClick={review ? onNextTrick : undefined} useCustomTable>
  {#snippet table()}
    <BridgeTable ariaLabel="Bridge hand table" dummyHand={hand.dummyHand} playerHand={hand.playerHand}
      dummySeat={active.dummySeat} declarerSeat={active.declarerSeat} isDummyTurn={active.isDummyTurn}
      isReviewing={!!review} showRemainingHand={!guided} pendingBySeat={pending} {tableCards} {winningCardId} animateCards={!guided} />
  {/snippet}
  {#snippet summary()}
    {#if !complete}
      <div class="full-hand-summary grouped-play-summary bridge-play-summary" aria-label="Bridge hand score">
        <div class="full-hand-summary-row current-hand bridge-current-hand-row" aria-label="Current hand">
          <div><span>Declarer</span><strong>{tricks.declarer}</strong></div>
          <div><span>Defense</span><strong>{tricks.defenders}</strong></div>
          <div><span>Tricks</span><strong>{hand.completedTricks.length} / 13</strong></div>
          <div><span>Target</span><strong>{contract.target}</strong></div>
        </div>
        {#if !guided}<div class="full-hand-summary-row table-score bridge-duplicate-row" aria-label="Bridge score">
          <div><span>NS</span><strong>{formatSignedScore(settlement.scores.ns)}</strong></div>
          <div><span>EW</span><strong>{formatSignedScore(settlement.scores.ew)}</strong></div>
          <div><span>Board</span><strong>{hand.bridgeBoardNumber ?? session.results.length + 1}</strong></div>
          <div><span>Score</span><strong>{settlement.result ? formatSignedScore(settlement.result.score) : "Playing"}</strong></div>
        </div>{/if}
      </div>
    {/if}
  {/snippet}
  {#snippet panel()}
    {#if complete}
      <GameResult game="Bridge" completion={guided ? null : "board"} title={guided ? "Guided board complete" : result.heading} summary={result.summary} />
      {#if !guided && milestone}
        <MatchMilestoneNotice {...bridgeMilestonePresentation(milestone, hand.opponentProfile)}
          note={completedChallenges.length ? `${completedChallenges.length} ${completedChallenges.length === 1 ? "challenge" : "challenges"} completed` : undefined} />
      {:else if !guided && completedChallenges.length}
        <MatchMilestoneNotice title={completedChallenges.length === 1 ? "Challenge complete" : "Challenges complete"} detail={completedChallenges.join(". ")} ariaLabel="Challenge complete" />
      {/if}
      {#if performance}
        {#if !guided}<TableReaction character={opponent.character} name={opponent.name} message={bridgeBoardReaction(performance)} />{/if}
        <AchievementSummary {...bridgeBoardAchievements(performance)} difficulty={guided ? undefined : opponent.difficulty} />
      {/if}
      <div class="hearts-result-stack" aria-label="Bridge hand score">
        <div class="hearts-hand-breakdown" aria-label="Bridge contract breakdown">
          <div class="hearts-hand-breakdown-row whist-score-row header">
            <span>Contract</span><span>Target</span><span>Declarer</span><span>Defense</span>
          </div>
          <div class="hearts-hand-breakdown-row whist-score-row active">
            <span>{contract.label}</span><strong>{contract.target}</strong><strong>{tricks.declarer}</strong><strong>{tricks.defenders}</strong>
          </div>
        </div>
        <dl class="bridge-result-details" aria-label="Bridge board settlement">
          <div><dt>Declarer</dt><dd>{bridgeSeatLabel(contract.declarer)}</dd></div>
          <div><dt>Dummy</dt><dd>{bridgeSeatLabel(contract.dummy)}</dd></div>
          <div><dt>Vulnerable</dt><dd>{contract.vulnerability}</dd></div>
          <div><dt>{contract.declarerSide ?? bridgeSideForSeat(contract.declarer)} this board</dt><dd>{formatSignedScore(settlement.result?.score ?? 0)}</dd></div>
          <div><dt>NS total</dt><dd>{formatSignedScore(settlement.scores.ns)}</dd></div>
          <div><dt>EW total</dt><dd>{formatSignedScore(settlement.scores.ew)}</dd></div>
        </dl>
      </div>
      {#if guided && boardReview}<BridgeGuidedRecap {session} review={boardReview} />
      {:else if !guided}{#key hand.id}<BridgeIndependentReview {session} onLesson={onReviewLesson} />{/key}{/if}
    {:else if review}
      {#if guided}
        <ExerciseFeedback coach="barbu" reserveSpace eyebrow="Trick complete" title="Why this trick ended this way"
          result={guidedReview?.winning} resultAriaLabel="Trick winner explained"
          explanation={guidedReview ? `${guidedReview.scoring} ${guidedReview.choice}` : ""} outcome={guidedReview?.next} />
      {:else}
        <div class="bridge-play-feedback">
          <ExerciseFeedback reserveSpace eyebrow="Trick complete" title="Read the table" outcome={bridgeReviewFeedback(review, contract)} {error} />
          <div class="bridge-active-hand-label">Next: {activeLabel}</div>
        </div>
        <CardChoiceHand cards={active.cards} ariaLabel="Remaining Bridge hand" className="hand full-hand-cards bridge-thumb-hand"
          cardClassName="card hand-card full-hand-card" readonly onSelect={() => {}} />
      {/if}
    {:else}
      <div class:bridge-dummy-turn-feedback={active.isDummyTurn} class="bridge-play-feedback">
        <ExerciseFeedback eyebrow="Your turn" title={active.isDummyTurn ? "Play from dummy" : active.declares ? "Play as declarer" : "Defend the contract"}
          coach={guided ? "barbu" : undefined} reserveSpace
          result={guidance ? `Rule: ${guidance.rule}` : prompt} explanation={guidance ? `Tactic: ${guidance.tip}` : ""} {error} />
        {#if !guided}<div class="bridge-active-hand-label">{activeLabel}</div>{/if}
      </div>
      <CardChoiceHand cards={active.cards} ariaLabel={active.isDummyTurn ? `${bridgeSeatLabel(active.dummySeat)} dummy hand` : "South Bridge hand"}
        className="hand full-hand-cards bridge-thumb-hand" cardClassName="card hand-card full-hand-card"
        getCardClasses={card => ({ heart: card.suit === "H", legal: legal.has(card.id), illegal: !legal.has(card.id), selected: selectedCardId === card.id })}
        isPressed={card => selectedCardId === card.id} onSelect={card => onSelect(card.id)} />
    {/if}
    {#if error && (complete || guided && review)}<p class="outcome warning">{error}</p>{/if}
    {#if guided && complete}
      <GuidedHandActions {onReplay} {onBack} {recommendation} onIndependentPlay={onNextHand} />
    {:else}<div class="action-row">
      <button class="secondary-action" onclick={onBack} type="button">Table</button>
      {#if complete}
        <button class="secondary-action" onclick={onReplay} type="button">Replay</button>
        <button class="primary-action" disabled={dealing} onclick={onNextHand} type="button">Next board</button>
      {:else if review}
        <button class="primary-action" onclick={onNextTrick} type="button"
          use:autoAdvanceReview={{ automatic: !guided && automatic && !dealing && !error, key: `${hand.id}:${session.fullHandReviewTrickCount}` }}>Next trick</button>
      {:else}
        <button class="primary-action" disabled={dealing || !legal.has(selectedCardId)} onclick={onPlay} type="button">Play card</button>
      {/if}
    </div>{/if}
  {/snippet}
</TablePlaySurface>

<style>
  .bridge-result-details { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 16px; margin: 0; }
  .bridge-result-details > div { min-width: 0; padding-block: 6px; border-bottom: 1px solid #ffffff26; overflow-wrap: anywhere; }
  dt { color: #dbe7d1; font-size: 0.75rem; }
  dd { margin: 3px 0 0; font-size: 0.9rem; font-weight: 700; }
</style>
