<script lang="ts">
  import TablePlaySurface from "../../components/TablePlaySurface.svelte";
  import CardFace from "../../components/CardFace.svelte";
  import CardBack from "../../components/CardBack.svelte";
  import GameResult from "../../components/GameResult.svelte";
  import MatchProgressionResult from "../../components/MatchProgressionResult.svelte";
  import { canastaHandPerformance, canastaMatchPerformance } from "../../domain/canastaAchievements";
  import { canastaHandAchievements, canastaMatchAchievements, canastaHandReaction, canastaMilestonePresentation } from "./canastaProgression";
  import { opponentProfilePresentation } from "../../presentation/opponentProfiles";
  import { opponentMatchReaction } from "../../presentation/opponentReactions";
  import type { MatchMilestone } from "../../domain/matchRecords";
  import type { HapticFeedback } from "../hapticFeedback";
  import ExerciseFeedback from "../../components/ExerciseFeedback.svelte";
  import GuidedHandActions from "../../components/GuidedHandActions.svelte";
  import IndependentHandReview from "../../components/IndependentHandReview.svelte";
  import CanastaHandRecap from "./CanastaHandRecap.svelte";
  import { canastaDef } from "../../games/canasta";
  import { guidedLessonRecommendation } from "../guidedHandFeature";
  import CanastaCards from "./CanastaCards.svelte";
  import CanastaMeldEditor from "./CanastaMeldEditor.svelte";
  import { canastaComplete, canastaNeedsThrees, canastaPickupBlockReason, legalCanastaDiscards, type CanastaAction, type CanastaSession } from "../../domain/canastaSession";
  import { completedCanastas, initialCanastaMinimum, isCanastaWild, canastaSpecial } from "../../domain/canastaRules";
  import { canastaObservation } from "../../domain/canastaPolicy";
  import { canastaCompletedMoments, type CanastaGuidedSession } from "../../domain/canastaLearning";
  import { canastaGuidance, canastaGuidedReview, canastaGuidedRecommendation } from "./canastaGuidance";
  import type { GuidedHandRecommendation } from "../../presentation/guidedLearning";
  import { formatCardList, formatCardText } from "../../presentation/cardDisplay";
  import { formatSignedScore } from "../../presentation/scorePresentation";
  import { canastaScoreRows, canastaMeldChangeText } from "./canastaScorePresentation";
  let { session, error, guided, haptics, milestone, completedChallenges = [], onContinue, onAction, onBack, onNext, onReplay, onNew, recommendation, onReviewLesson }: {
    guided?: CanastaGuidedSession; onContinue?: () => void;
    haptics?: HapticFeedback; milestone?: MatchMilestone; completedChallenges?: readonly string[];
    session: CanastaSession; error: string; onAction: (action: CanastaAction) => boolean;
    onBack: () => void; onNext: () => void; onReplay: () => void; onNew: () => void;
    recommendation?: GuidedHandRecommendation;
    onReviewLesson?: (action: string) => void;
  } = $props();
  let selected = $state(""), team = $state(0), editor = $state<"meld" | "pickup" | null>(null);
  const hand = $derived(session.hand), cards = $derived(hand.hands[0]), top = $derived(hand.discards.at(-1));
  const finished = $derived(hand.phase === "complete"), complete = $derived(!guided && canastaComplete(session));
  const opponent = $derived(opponentProfilePresentation(session.opponentProfile));
  const handPerformance = $derived(canastaHandPerformance(session));
  const performance = $derived(!guided ? canastaMatchPerformance(session) : null);
  const scoreRows = $derived(hand.result ? canastaScoreRows(hand.result) : []);
  const reviewing = $derived(Boolean(guided?.review));
  const guidance = $derived(guided && !finished ? canastaGuidance(canastaObservation(session), selected) : null);
  const meldAdvice = $derived(guidance?.meldChanges ? canastaMeldChangeText(guidance.meldChanges) : "");
  const review = $derived(guided?.review ? canastaGuidedReview(guided.review) : null);
  const legal = $derived(legalCanastaDiscards(hand).map(card => card.id));
  const three = $derived(cards.find(card => card.id === selected && card.rank === "3") ?? cards.find(card => card.rank === "3"));
  const needsThrees = $derived(canastaNeedsThrees(hand));
  const special = $derived(hand.phase === "play" && hand.drewStock && !hand.sides[0].opened ? canastaSpecial(cards) : null);
  const pickupBlock = $derived(canastaPickupBlockReason(hand));
  const canPickup = $derived(!pickupBlock);
  const prompt = $derived(needsThrees ? "Expose threes before continuing. You may keep one before your team opens."
    : hand.phase === "draw" ? pickupBlock || "Draw from stock or take the pile with a matching natural pair."
    : "Meld if you wish, then choose a discard.");
  function act(action: CanastaAction) { const accepted = onAction(action); if (accepted) selected = ""; return accepted; }
</script>

<TablePlaySurface flowLayout stableFeedback={Boolean(guided)} mode={finished ? "result" : "play"} title={guided ? "Guided Canasta" : "Canasta"} ariaLabel="Canasta hand" statusLabel={guided ? "Hand" : `Hand · ${opponent.difficulty}`}
  statusValue={String(session.handNumber)} {onBack} showTable={!finished} useCustomTable surfaceClassName="canasta-play-surface"
  tableAriaLabel="Canasta melds and piles" tableCards={[]} panelAriaLabel="Canasta decisions">
  {#snippet summary()}
    <div class="full-hand-summary grouped-play-summary" aria-label="Canasta score">
      <div class="full-hand-summary-row current-hand" style="grid-template-columns: repeat(4, minmax(0, 1fr))">
        <div><span>Us</span><strong>{session.scores[0]}</strong></div><div><span>Them</span><strong>{session.scores[1]}</strong></div>
        <div><span>{guided ? "Format" : "Target"}</span><strong>{guided ? "One hand" : "8500"}</strong></div><div><span>Opening</span><strong>{hand.sides[0].opened ? "Made" : initialCanastaMinimum(session.scores[0])}</strong></div>
      </div>
    </div>
  {/snippet}
  {#snippet table()}
    <div class="canasta-table">
      <div class="players" aria-label="Canasta players"><span>West · {hand.hands[1].length}</span><strong>North · Partner · {hand.hands[2].length}</strong><span>East · {hand.hands[3].length}</span></div>
      <div class="piles">
        <button type="button" disabled={reviewing || hand.phase !== "draw" || needsThrees} onclick={() => act({ type: "draw" })} aria-label="Draw stock" class="pile">
          <span><CardBack decorative /></span><strong>Stock {hand.stock.length}</strong></button>
        <button type="button" disabled={reviewing || hand.phase !== "draw" || !canPickup} onclick={() => { editor = "pickup"; }} aria-label="Take discard pile" class="pile">
          <span>{#if top}<CardFace card={top} />{:else}<span class="empty">Empty</span>{/if}</span><strong>Pile {hand.discards.length}</strong></button>
        <div class="table-facts"><strong>{completedCanastas(hand.sides[0])} / 2 canastas</strong><span>{hand.sides[0].opened ? "Partnership opened" : hand.stock.length <= 8 ? "No opening bonus" : "Opening bonus available"}</span>
          <span>{cards.length} cards in hand</span>
          {#if hand.talons[0].length}<span>{hand.talons[0].length} bonus cards next turn</span>{/if}</div>
      </div>
      <div class="team-tabs" role="tablist" aria-label="Meld partnership">
        <button role="tab" aria-selected={team === 0} onclick={() => { team = 0; }} type="button">Our melds ({hand.sides[0].melds.length})</button>
        <button role="tab" aria-selected={team === 1} onclick={() => { team = 1; }} type="button">Their melds ({hand.sides[1].melds.length})</button>
      </div>
      <div class="meld-area" role="tabpanel" aria-label={team === 0 ? "Our melds" : "Their melds"}>
        {#each hand.sides[team].melds as meld}
          <details class="meld" class:completed={meld.cards.length === 7}>
            <summary><span class="meld-card"><CardFace card={meld.cards[0]} decorative /></span>
              <span><strong>{meld.rank} · {meld.cards.length}/7</strong><small>{meld.cards.length === 7 ? "Canasta" : "Open meld"} · {meld.cards.filter(isCanastaWild).length} wild</small></span></summary>
            <p>{formatCardList(meld.cards)}</p>
          </details>
        {:else}<p class="no-melds">No melds</p>{/each}
        {#if hand.sides[team].threes.length}<p class="threes">Threes: {formatCardList(hand.sides[team].threes)}</p>{/if}
      </div>
    </div>
  {/snippet}
  {#snippet panel()}
    {#if finished && hand.result}
      <GameResult game="Canasta" completion={complete ? "match" : null}
        title={guided ? "Guided hand complete" : complete ? session.scores[0] === session.scores[1] ? "Match tied" : session.scores[0] > session.scores[1] ? "Your partnership wins" : "West and East won" : "Hand complete"}
        summary={hand.result.reason} />
      <MatchProgressionResult profile={session.opponentProfile} guided={Boolean(guided)} {completedChallenges}
        celebration={performance && milestone ? canastaMilestonePresentation(milestone, session.opponentProfile) : undefined}
        reaction={handPerformance ? performance ? performance.margin === 0 ? "An even match." : opponentMatchReaction(session.opponentProfile, performance.won ? "win" : "loss") : canastaHandReaction(handPerformance) : undefined}
        achievement={performance ? canastaMatchAchievements(performance) : !guided && handPerformance ? canastaHandAchievements(handPerformance) : undefined} />
      <table class="score-breakdown" aria-label="Canasta hand scoring">
        <thead><tr><th>Hand score</th><th>Us</th><th>Them</th></tr></thead><tbody>
          {#each scoreRows as row}
            <tr><th scope="row">{row.label}</th>{#each row.values as points}<td class:negative={points !== null && points < 0}>{points === null ? "-" : formatSignedScore(points)}</td>{/each}</tr>
          {/each}
          <tr class="total"><th scope="row">Total</th>{#each hand.result.scores as score}<td class:negative={score.total < 0}>{formatSignedScore(score.total)}</td>{/each}</tr>
        </tbody>
      </table>
      {#if guided}
        <CanastaHandRecap moments={guided.moments} />
        <GuidedHandActions {onReplay} {onBack} {recommendation} onIndependentPlay={onNext} />
      {:else}
        {#if onReviewLesson}
          {#key session.handNumber}
            <IndependentHandReview loadReview={() => canastaCompletedMoments(session)}
              recommendationFor={moments => guidedLessonRecommendation(canastaDef.learnSteps, canastaGuidedRecommendation(moments), onReviewLesson)}>
              {#snippet recap(moments)}<CanastaHandRecap {moments} />{/snippet}
            </IndependentHandReview>
          {/key}
        {/if}
        <div class="action-row"><button class="secondary-action" onclick={onBack} type="button">Table</button>{#if !complete}<button class="secondary-action" onclick={onReplay} type="button">Replay hand</button>{/if}
        <button class="primary-action" onclick={complete ? onNew : onNext} type="button">{complete ? "New match" : "Next hand"}</button></div>{/if}
    {:else}
      {#if guided && guidance}
        <ExerciseFeedback coach="barbu" reserveSpace eyebrow={review ? "Decision review" : "Your turn"} title={review ? "What changed" : guidance.title}
          result={review ? `${review.title} ${review.next}` : `Rule: ${guidance.rule}`} explanation={review ? review.explanation : `Tactic: ${guidance.tip}${meldAdvice ? ` ${meldAdvice}` : ""}`}
          outcome={review ? review.facts : guidance.facts} {error} />
      {:else}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (Long turn explanations scroll without resizing the table.) -->
        <div class="canasta-prompt" role="region" aria-label="Canasta turn instructions" tabindex="0" aria-live="polite"><p class="result">{formatCardText(error || prompt)}</p><p class="last-action">{formatCardText(hand.log.at(-1) ?? "")}</p></div>
      {/if}
      <CanastaCards {cards} readonly={reviewing} selected={selected ? [selected] : []} legal={hand.phase === "play" ? [...legal, ...cards.filter(card => card.rank === "3").map(card => card.id)] : undefined}
        onSelect={card => { selected = selected === card.id ? "" : card.id; if (selected && (legal.includes(selected) || card.rank === "3")) haptics?.emit("selection"); }} />
      <div class="action-row">
        {#if reviewing}
          <button class="secondary-action" onclick={onBack} type="button">Table</button>
          <button class="primary-action" onclick={onContinue} type="button">Continue</button>
        {:else if hand.phase === "draw"}
          <button class="primary-action" disabled={needsThrees} onclick={() => act({ type: "draw" })} type="button">{hand.stock.length ? "Draw stock" : "End hand"}</button>
          <button class="secondary-action" disabled={!canPickup} onclick={() => { editor = "pickup"; }} type="button">Take pile</button>
        {:else}
          <button class="secondary-action" disabled={needsThrees} onclick={() => { editor = "meld"; }} type="button">Meld cards</button>
          <button class="primary-action" disabled={!legal.includes(selected)} onclick={() => act({ type: "discard", cardId: selected })} type="button">{cards.length === 1 && completedCanastas(hand.sides[0]) >= 2 ? "Go out" : "Discard"}</button>
        {/if}
        {#if !reviewing}
          {#if special}<button class="secondary-action" type="button" onclick={() => act({ type: "special" })}>Declare {special.name}</button>
          {:else if three}<button class="secondary-action" type="button" onclick={() => act({ type: "expose", cardId: three.id })}>Expose three</button>{/if}
        {/if}
      </div>
    {/if}
    {#if finished && error}<p class="outcome warning" role="alert">{error}</p>{/if}
  {/snippet}
</TablePlaySurface>
{#if editor}<CanastaMeldEditor {session} {haptics} guided={Boolean(guided)} pickup={editor === "pickup"} onConfirm={act} onClose={() => { editor = null; }} />{/if}

<style>
  :global(.canasta-play-surface) { --canasta-hand-height: clamp(96px, calc(100dvh - 560px), 164px); }
  :global(.app-shell.fixed-play-screen .table-play-surface.canasta-play-surface.flow-play.compact-play.stable-feedback) { --flow-feedback-height: clamp(88px, 16dvh, 120px); }
  :global(.app-shell.fixed-play-screen .table-play-surface.canasta-play-surface.flow-play.compact-play .table-play-panel) { min-height: 0; }
  :global(.canasta-play-surface.flow-play > .play-board-region) { min-height: 210px; flex-basis: 210px; }
  :global(.canasta-play-surface.flow-play .action-row) { height: 52px; min-height: 52px; }
  .canasta-table { height: 100%; display: flex; flex-direction: column; gap: 6px; padding: 8px; background: #285342; border-block: 1px solid #759783; color: #f7faf3; }
  .players { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 4px; font-size: 0.68rem; }
  .piles { display: flex; align-items: center; gap: 18px; padding: 4px 0; }
  .pile { display: grid; justify-items: center; gap: 3px; padding: 0; background: transparent; color: inherit; border: 0; }
  .pile > span { display: block; width: 54px; aspect-ratio: 500 / 726; }.pile strong { font-size: 0.72rem; }.pile:disabled { opacity: 1; }
  .pile:focus-visible { outline: 2px solid #f5f1cf; outline-offset: 2px; }
  .empty { display: grid; place-items: center; height: 100%; border: 1px dashed #98b9a7; font-size: 0.65rem; }
  .table-facts { display: grid; gap: 5px; flex: 1; font-size: 0.7rem; }.table-facts span { color: #cddfd1; }
  .team-tabs { display: flex; gap: 4px; }.team-tabs button { flex: 1; min-height: 32px; padding: 5px; font-size: 0.75rem; background: transparent; color: #e0eee6; border: 0; border-bottom: 2px solid transparent; }
  .team-tabs button[aria-selected="true"] { border-color: #f5f1cf; color: #fff6ce; }
  .meld-area { flex: 1; min-height: 38px; overflow: auto; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; align-content: start; }
  .meld { min-width: 0; }.meld summary { display: flex; gap: 6px; align-items: center; cursor: pointer; min-height: 44px; }
  .meld p { font-size: 0.75rem; line-height: 1.4; margin: 4px 0; }
  .meld-card { display: block; width: 26px; height: 38px; flex: none; }
  .meld strong, .meld small { display: block; font-size: 0.72rem; }.meld small { color: #ccdfd0; font-size: 0.62rem; margin-top: 3px; }
  .meld.completed summary { background: #f5e4a91a; border-radius: 4px; }
  .meld.completed small { color: #f5e4a9; font-weight: 700; }
  .no-melds, .threes { margin: 0; font-size: 0.72rem; padding: 6px 0; grid-column: 1 / -1; }
  .canasta-prompt { height: 70px; overflow-y: auto; }
  .last-action { font-size: 0.72rem; color: #d0dfd4; margin: 4px 0; }
  .score-breakdown { width: 100%; table-layout: fixed; border-collapse: collapse; font-size: 0.8rem; font-variant-numeric: tabular-nums; }
  .score-breakdown th, .score-breakdown td { border-bottom: 1px solid #ffffff30; padding: 8px 4px; text-align: right; overflow-wrap: anywhere; }
  .score-breakdown th:first-child { text-align: left; width: 60%; font-weight: 500; }
  .score-breakdown td.negative { color: #ffb3a5; }.score-breakdown .total th, .score-breakdown .total td { font-weight: 700; border-top: 2px solid #b8cbb7; }
  @media (max-height: 650px) {
    :global(.canasta-play-surface) { --canasta-hand-height: 72px; }
    :global(.canasta-play-surface.flow-play > .play-board-region) { min-height: 184px; flex-basis: 184px; }
    :global(.app-shell.fixed-play-screen .table-play-surface.canasta-play-surface.flow-play .table-play-panel) { gap: 4px; }
    .pile > span { width: 40px; }
    .table-facts { gap: 2px; }.piles { padding: 0; }
  }
  @media (min-width: 600px) and (min-height: 900px) {
    :global(.canasta-play-surface) { --canasta-hand-height: 230px; --canasta-card-max: 72px; }
    .piles { width: 100%; max-width: 480px; margin-inline: auto; justify-content: center; gap: 28px; }
    .pile > span { width: 72px; }
    .table-facts { flex: 0 1 220px; }
  }
</style>
