<script lang="ts">
  import TablePlaySurface from "../../components/TablePlaySurface.svelte";
  import CardFace from "../../components/CardFace.svelte";
  import CardBack from "../../components/CardBack.svelte";
  import CardChoiceHand from "../../components/CardChoiceHand.svelte";
  import GameResult from "../../components/GameResult.svelte";
  import AchievementSummary from "../../components/AchievementSummary.svelte";
  import MatchMilestoneNotice from "../../components/MatchMilestoneNotice.svelte";
  import TableReaction from "../../components/TableReaction.svelte";
  import type { MatchMilestone } from "../../domain/matchRecords";
  import { opponentProfilePresentation } from "../../presentation/opponentProfiles";
  import { opponentMatchReaction } from "../../presentation/opponentReactions";
  import { ginHandPerformance, ginMatchPerformance } from "../../domain/ginAchievements";
  import { ginHandAchievements, ginMatchAchievements, ginMilestonePresentation } from "./ginProgression";
  import ExerciseFeedback from "../../components/ExerciseFeedback.svelte";
  import GuidedHandActions from "../../components/GuidedHandActions.svelte";
  import type { GuidedHandRecommendation } from "../../presentation/guidedLearning";
  import GinHandRecap from "./GinHandRecap.svelte";
  import GinIndependentReview from "./GinIndependentReview.svelte";
  import { ginGuidance, ginGuidedReview } from "./ginGuidance";
  import { ginObservation } from "../../domain/ginRummyPolicy";
  import type { GinGuidedSession } from "../../domain/ginRummyLearning";
  import { bestMeldLayout } from "../../domain/rummyMelds";
  import { ginComplete, ginDiscardLayout, ginScoreBreakdown, type GinSession, type GinAction } from "../../domain/ginRummySession";
  import { ginRulesFor } from "../../domain/ginRummyRules";
  import { ginProfileNames } from "../../presentation/ginRummyDisplay";
  import { formatCardText } from "../../presentation/cardDisplay";
  import { compareGinCardsForDisplay, formatGinCardList, formatRummyMeld } from "../../presentation/rummyDisplay";

  let { session, selectedCardId, error, guided, miniHand, milestone, completedChallenges = [], onContinue, onSelect, onAction, onBack, onNext, onReplay, onNew, recommendation, onReviewLesson }: {
    guided?: GinGuidedSession; onContinue?: () => void;
    milestone?: MatchMilestone; completedChallenges?: readonly string[];
    miniHand?: { title: string; turn: string; reviewing: boolean; done: boolean; goalMet: boolean; message: string; detail?: string };
    session: GinSession; selectedCardId: string; error: string; onSelect: (id: string) => void;
    onAction: (action: GinAction) => void; onBack: () => void; onNext?: () => void; onReplay?: () => void; onNew?: () => void;
    recommendation?: GuidedHandRecommendation;
    onReviewLesson?: (action: string) => void;
  } = $props();
  let hand = $derived(session.hand);
  let ginRules = $derived(ginRulesFor(session.settings));
  let coached = $derived(Boolean(guided || miniHand));
  let finished = $derived(!miniHand && hand.phase === "complete");
  let gameOver = $derived(!guided && ginComplete(session));
  let reviewing = $derived(Boolean(guided?.review || miniHand?.reviewing));
  let guidance = $derived(guided && !finished ? ginGuidance(ginObservation(session), selectedCardId, session.settings) : null);
  let review = $derived(guided?.review ? ginGuidedReview(guided.review) : null);
  let layout = $derived(bestMeldLayout(hand.hands[0]));
  let preview = $derived(ginDiscardLayout(hand, selectedCardId));
  let upcard = $derived(hand.discards.at(-1));
  let canDrawStock = $derived(!reviewing && hand.turn === 0 && hand.phase === "draw");
  let canTakeUpcard = $derived(!reviewing && hand.turn === 0 && (hand.phase === "offer" || hand.phase === "draw") && !hand.forcedStock && Boolean(upcard));
  let settlement = $derived(ginScoreBreakdown(session));
  let result = $derived(hand.result);
  let opponent = $derived(opponentProfilePresentation(coached ? undefined : session.opponentProfile));
  let handPerformance = $derived(finished ? ginHandPerformance(session) : null);
  let performance = $derived(!coached ? ginMatchPerformance(session) : null);
  let reaction = $derived(performance ? opponentMatchReaction(session.opponentProfile, performance.won ? "win" : "loss")
    : handPerformance?.gin ? "Gin! Every card belongs to a meld."
    : handPerformance?.undercut ? "You caught my knock. Nicely played."
    : handPerformance?.won ? "A successful knock. Good timing."
    : handPerformance?.draw ? "The stock ran out. Time for another deal."
    : "The points went my way this time. There's another hand ahead.");
  let handCalculation = $derived(result?.knocker == null ? "" : result.kind === "gin"
    ? `${result.layouts[1 - result.knocker].points} opponent deadwood + ${ginRules.ginBonus} gin bonus = ${result.points} points.`
    : result.kind === "undercut"
    ? `${result.layouts[result.knocker].points} knocker deadwood - ${result.layouts[1 - result.knocker].points} defender deadwood + ${ginRules.undercutBonus} undercut bonus = ${result.points} points.`
    : `${result.layouts[1 - result.knocker].points} defender deadwood - ${result.layouts[result.knocker].points} knocker deadwood = ${result.points} points.`);
  let prompt = $derived(hand.phase === "offer" ? "Take the opening upcard or pass."
    : hand.phase === "draw" ? hand.forcedStock ? "Both players passed. Draw from the stock." : "Draw from the stock or take the upcard."
    : "Choose your discard. Knock with 10 or less, or keep playing.");
  let resultTitle = $derived(gameOver ? session.scores[0] >= ginRules.target ? "You won the game" : `${opponent.name} won the game`
    : hand.result?.kind === "draw" ? "Hand drawn" : `${hand.result?.winner === 0 ? "You" : opponent.name} ${hand.result?.kind === "gin" ? "went gin" : hand.result?.kind === "undercut" ? "undercut" : "won the hand"}`);
</script>

<TablePlaySurface flowLayout stableFeedback={coached} mode={finished ? "result" : "play"}
  title={miniHand?.title ?? (guided ? "Guided Gin Rummy" : "Gin Rummy")} ariaLabel="Gin Rummy hand"
  eyebrow={miniHand ? "Mini-hand" : ginProfileNames[session.settings.profile]}
  statusLabel={miniHand ? "Turn" : guided ? "Hand" : `Hand · ${opponent.difficulty}`} statusValue={miniHand?.turn ?? String(session.handNumber)} {onBack} showTable={!finished} useCustomTable
  tableAriaLabel="Gin Rummy piles" tableCards={[]} panelAriaLabel="Gin Rummy decisions" surfaceClassName="gin-play-surface">
  {#snippet summary()}
    <div class="full-hand-summary grouped-play-summary" aria-label={coached && !finished ? "Gin Rummy hand summary" : "Gin Rummy score"}>
      <div class="full-hand-summary-row current-hand" style="grid-template-columns: repeat(4, minmax(0, 1fr))">
        {#if coached && !finished}
        <div><span>Deadwood</span><strong>{layout.points}</strong></div>
        <div><span>Melds</span><strong>{layout.melds.length}</strong></div>
        <div><span>Cards</span><strong>{hand.hands[0].length}</strong></div>
        {:else}
        <div><span>You</span><strong>{session.scores[0]}</strong></div>
        <div><span>{opponent.name}</span><strong>{session.scores[1]}</strong></div>
        <div><span>{guided ? "Format" : "Target"}</span><strong>{guided ? "One hand" : ginRules.target}</strong></div>
        {/if}
        <div><span>Dealer</span><strong>{hand.dealer === 0 ? "You" : opponent.name}</strong></div>
      </div>
    </div>
  {/snippet}
  {#snippet table()}
    <div class="gin-table" class:guided-table={coached}>
      <p class="opponent">{opponent.name} <span>10 cards</span></p>
      <div class="piles">
        <button class="pile" disabled={!canDrawStock} onclick={() => onAction({ type: "draw", source: "stock" })} aria-label="Draw stock" type="button">
          <span class="stock-back"><CardBack decorative /></span><strong>Stock <span>{hand.stock.length}</span></strong>
        </button>
        <button class="pile" disabled={!canTakeUpcard} onclick={() => onAction({ type: "draw", source: "discard" })} aria-label="Take upcard" type="button">
          <span class="upcard">{#if upcard}{#key upcard.id}<span class="upcard-face" class:arriving={!coached}><CardFace card={upcard} /></span>{/key}{:else}<span class="empty-pile">Empty</span>{/if}</span><strong>Upcard</strong>
        </button>
      </div>
      {#if !coached}<p class="last-action" aria-live="polite">{formatCardText(hand.message.replace(/^Barbu\b/, opponent.name))}</p>{/if}
    </div>
  {/snippet}
  {#snippet panel()}
    {#if finished && hand.result}
      <GameResult game="Gin Rummy" title={guided ? "Guided hand complete" : resultTitle} completion={gameOver ? "game" : null}
        summary={hand.result.kind === "draw" ? "Two stock cards remain. No points; the same dealer deals again."
          : `${hand.result.winner === 0 ? "You score" : `${opponent.name} scores`} ${hand.result.points} points ${hand.result.kind === "gin" ? "for gin" : hand.result.kind === "undercut" ? "for an undercut" : "after knocking"}.`} />
      {#if performance && milestone}
        <MatchMilestoneNotice {...ginMilestonePresentation(milestone, session.opponentProfile)}
          note={completedChallenges.length ? `${completedChallenges.length} ${completedChallenges.length === 1 ? "challenge" : "challenges"} completed` : undefined} />
      {:else if performance && completedChallenges.length}
        <MatchMilestoneNotice title={completedChallenges.length === 1 ? "Challenge complete" : "Challenges complete"} detail={completedChallenges.join(". ")} ariaLabel="Challenge complete" />
      {/if}
      {#if !coached}<TableReaction character={opponent.character} name={opponent.name} message={reaction} />{/if}
      {#if performance}<AchievementSummary {...ginMatchAchievements(performance)} difficulty={opponent.difficulty} />
      {:else if handPerformance}<AchievementSummary {...ginHandAchievements(handPerformance)} difficulty={coached ? undefined : opponent.difficulty} />{/if}
      {#if handCalculation}<p class="hand-calculation">{handCalculation}</p>{/if}
      {#if guided}
        <GinHandRecap moments={guided.moments} result={hand.result} />
      {/if}
      {#if gameOver}
        <section class="gin-settlement" aria-label="Gin Rummy final scoring">
          <h2>Final scoring</h2>
          <p>First to {ginRules.target} hand points wins. Bonuses are added after the game.</p>
          <table>
            <thead><tr><th scope="col">Points</th><th scope="col">You</th><th scope="col">{opponent.name}</th></tr></thead>
            <tbody>
              <tr><th scope="row">From hands</th>{#each settlement as score}<td>{score.handPoints}</td>{/each}</tr>
              <tr><th scope="row">Hands won</th>{#each settlement as score}<td>{score.handsWon}</td>{/each}</tr>
              <tr><th scope="row">Box bonus ({ginRules.boxBonus} per win)</th>{#each settlement as score}<td>+{score.boxBonus}</td>{/each}</tr>
              <tr><th scope="row">Game bonus{settlement.some(score => score.gameBonus === ginRules.gameBonus * 2) ? " (shutout)" : ""}</th>{#each settlement as score}<td>+{score.gameBonus}</td>{/each}</tr>
            </tbody>
            <tfoot><tr><th scope="row">Final total</th>{#each settlement as score}<td>{score.total}</td>{/each}</tr></tfoot>
          </table>
        </section>
      {/if}
      {#each hand.result.layouts as final, player}
        <section class="meld-review" aria-label={`${player === 0 ? "Your" : `${opponent.name}'s`} melds`}>
          <h2>{player === 0 ? "You" : opponent.name}: {final.points} deadwood</h2>
          {#each final.melds as meld}<p>{meld.kind === "set" ? "Set" : "Run"}: {formatRummyMeld(meld)}</p>{/each}
          {#each final.layoffs as layoff}<p>Laid off: {formatGinCardList(layoff.cards)}</p>{/each}
          <p>Deadwood: {final.deadwood.length ? formatGinCardList(final.deadwood) : "None"}</p>
        </section>
      {/each}
      {#if !guided}
        {#key hand}
          <GinIndependentReview {session} onLesson={onReviewLesson} />
        {/key}
      {/if}
      {#if guided && onReplay && onNext}
        <GuidedHandActions {onReplay} {onBack} {recommendation} onIndependentPlay={onNext} />
      {:else}<div class="action-row">
        {#if gameOver}<button class="secondary-action" onclick={onBack} type="button">Table</button>
        {:else}<button class="secondary-action" onclick={onReplay} type="button">Replay hand</button>{/if}
        <button class="primary-action" onclick={gameOver ? onNew : onNext} type="button">{gameOver ? "New game" : "Next hand"}</button>
      </div>{/if}
    {:else}
      {#if miniHand}
        <ExerciseFeedback coach="barbu" reserveSpace eyebrow={reviewing ? "Turn complete" : "Your turn"}
          title={reviewing ? "What changed" : "Choose your move"} result={miniHand.message} explanation={miniHand.detail} />
      {:else if guided && guidance}
        <ExerciseFeedback coach="barbu" reserveSpace eyebrow={review ? "Decision review" : "Your turn"}
          title={review ? "What changed" : "Choose your move"}
          result={review ? review.title : `Rule: ${guidance.rule}`}
          explanation={review ? review.explanation : `Tactic: ${guidance.tip}`}
          outcome={review ? guided.review?.action.type === "draw" ? undefined : formatCardText(hand.message) : guidance.facts} />
      {:else}
      <p class="result turn-prompt">{prompt}</p>
      <div class="hand-analysis" aria-label="Your Gin Rummy melds">
        <strong>Deadwood: {preview ? preview.points : layout.points}{preview ? " after discard" : ""}</strong>
        <span>{layout.melds.length ? layout.melds.map(formatRummyMeld).join(" / ") : "No complete melds yet"}</span>
      </div>
      {/if}
      <CardChoiceHand cards={hand.hands[0]} compareCards={compareGinCardsForDisplay} ariaLabel="Your Gin Rummy hand" className="hand full-hand-cards"
        readonly={reviewing}
        cardClassName="card hand-card full-hand-card" onSelect={card => onSelect(card.id)} isPressed={card => card.id === selectedCardId}
        getCardClasses={card => ({ legal: card.id !== hand.blockedDiscard, illegal: card.id === hand.blockedDiscard, selected: card.id === selectedCardId })} />
      <div class="action-row gin-actions" aria-label="Gin turn actions">
        <button class="secondary-action" onclick={onBack} type="button">Table</button>
        {#if reviewing}
          <button class="primary-action" onclick={onContinue} type="button">
            {miniHand ? miniHand.done ? (miniHand.goalMet ? "Finish mini-hand" : "Retry mini-hand") : "Next turn" : "Continue"}
          </button>
        {:else if hand.phase === "offer"}
          <button class="secondary-action" onclick={() => onAction({ type: "pass" })} type="button">Pass upcard</button>
          <button class="primary-action" disabled={!canTakeUpcard} onclick={() => onAction({ type: "draw", source: "discard" })} type="button">Take upcard</button>
        {:else if hand.phase === "draw"}
          <button class="primary-action" disabled={!canDrawStock} onclick={() => onAction({ type: "draw", source: "stock" })} type="button">Draw stock</button>
          <button class="secondary-action" disabled={!canTakeUpcard} onclick={() => onAction({ type: "draw", source: "discard" })} type="button">Take upcard</button>
        {:else}
          <button class={miniHand ? "primary-action" : "secondary-action"} disabled={!preview}
            onclick={() => onAction({ type: "discard", cardId: selectedCardId })} type="button">Discard</button>
          {#if !miniHand}
            <button class="primary-action" disabled={!preview || preview.points > ginRules.knockLimit} onclick={() => onAction({ type: "discard", cardId: selectedCardId, knock: true })} type="button">{preview?.points === 0 ? "Go gin" : "Knock"}</button>
          {/if}
        {/if}
      </div>
    {/if}
    {#if error}<p class="outcome warning" role="alert">{error}</p>{/if}
  {/snippet}
</TablePlaySurface>

<style>
  :global(.topbar.table-play-topbar:is(.compact-play, .compact-result):has(+ .gin-play-surface) .eyebrow) { display: block; margin: 0 0 2px; font-size: 0.625rem; line-height: 1.1; }
  :global(.gin-play-surface.flow-play > .play-board-region) { min-height: 168px; flex-basis: 168px; }
  :global(.gin-play-surface.flow-play.stable-feedback > .play-board-region) { min-height: 140px; flex-basis: 140px; }
  .gin-table {
    /* Reserve room for both labels and the two-line turn message. */
    --gin-pile-width: clamp(45px, min(24cqw, calc((100cqh - 100px) / 1.452)), 72px);
    height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; padding: 6px; background: #285342; color: #f7faf3; border-block: 1px solid #718d77;
  }
  .opponent, .last-action { margin: 0; font-size: 0.8rem; line-height: 1.3; text-align: center; }
  .guided-table { --gin-pile-width: clamp(45px, min(24cqw, calc((100cqh - 60px) / 1.452)), 72px); }
  .opponent { font-weight: 700; }.opponent span { margin-left: 8px; font-weight: 400; color: #d8e1d5; }
  .last-action { height: 2.6em; overflow-y: auto; flex: none; }
  .turn-prompt { min-height: calc(2.08rem + 8px); }
  .gin-actions { min-height: 52px; }
  .piles { display: flex; justify-content: center; gap: 28px; }
  .pile { display: grid; gap: 5px; justify-items: center; padding: 2px; min-width: 70px; background: transparent; color: #f7faf3; border: 0; cursor: pointer; }
  .pile:disabled { opacity: 1; cursor: default; }.pile:focus-visible { outline: 2px solid #ead490; outline-offset: 3px; }
  .pile strong { font-size: 0.75rem; }.pile strong span { margin-left: 4px; color: #ead490; }
  .upcard, .stock-back { display: block; width: var(--gin-pile-width); aspect-ratio: 500 / 726; }
  .upcard-face { display: block; width: 100%; height: 100%; }
  .upcard-face.arriving { animation: gin-card-arrival .22s ease-out; }
  @keyframes gin-card-arrival { from { opacity: .5; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
  @media (prefers-reduced-motion: reduce) { .upcard-face.arriving { animation: none; } }
  .empty-pile { display: grid; place-items: center; width: 100%; height: 100%; border: 1px dashed #b7cabb; border-radius: 3px; font-size: 0.65rem; color: #d8e1d5; }
  .hand-analysis { display: grid; gap: 4px; font-size: 0.75rem; line-height: 1.3; min-height: 36px; }
  .hand-analysis strong { color: #ead490; }.hand-analysis span { color: #d8e1d5; min-height: 2.6em; }
  .meld-review { border-top: 1px solid #ffffff26; padding: 10px 0; }
  .meld-review h2 { font-size: 1rem; margin: 0 0 8px; }.meld-review p { font-size: 0.85rem; line-height: 1.4; margin: 4px 0; }
  .hand-calculation, .gin-settlement p { font-size: 0.8rem; line-height: 1.4; margin: 0; }
  .gin-settlement h2 { font-size: 1rem; margin: 0 0 6px; }
  .gin-settlement table { width: 100%; table-layout: fixed; border-collapse: collapse; font-size: 0.8rem; margin-top: 8px; }
  .gin-settlement th, .gin-settlement td { padding: 5px 4px; text-align: right; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
  .gin-settlement th:first-child { width: 58%; text-align: left; }
  .gin-settlement tbody th { font-weight: 400; }
  .gin-settlement thead, .gin-settlement tfoot { border-block: 1px solid #ffffff26; }
  .gin-settlement tfoot { font-weight: 700; }
</style>
