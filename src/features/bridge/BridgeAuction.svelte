<script lang="ts">
  import { onMount } from "svelte";
  import CardChoiceHand from "../../components/CardChoiceHand.svelte";
  import GameResult from "../../components/GameResult.svelte";
  import CharacterPortrait from "../../components/CharacterPortrait.svelte";
  import GuidedHandActions from "../../components/GuidedHandActions.svelte";
  import BridgeAuctionHistory from "./BridgeAuctionHistory.svelte";
  import BridgeBoardReviewView from "./BridgeBoardReview.svelte";
  import BridgeIndependentReview from "./BridgeIndependentReview.svelte";
  import type { BridgeBoardReview } from "../../domain/bridgeDecisionReview";
  import type { GuidedHandRecommendation } from "../../presentation/guidedLearning";
  import { bridgeAuctionGuidance, bridgeControlSummary } from "./bridgeGuidance";
  import { bridgeSystemAgreement } from "../../domain/bridgeSystems";
  import { bridgeHighCardPoints } from "../../domain/bridgeBidding";
  import { formatCardText } from "../../presentation/cardDisplay";
  import { explainBridgeCall } from "./bridgeBidExplanation";
  import { bridgeAuctionStatus, bridgeLegalCallOptions, bridgeSuggestedCallForHand, bridgeFinalizeContract,
    bridgeBidOptions, bridgeCallLongLabel, type BridgeCallOption } from "../../domain/bridgeAuction";
  import type { BridgeSession } from "../../domain/bridgeSession";
  import { bridgeSeatLabel, bridgeDealerSeat, bridgeDealerIndex, bridgeVulnerabilityForHand } from "./bridgePresentation";
  import { opponentProfilePresentation } from "../../presentation/opponentProfiles";
  let { session, error, dealing, guided = false, onReplay, onIndependentPlay, onBack, onSelectCall, onConfirm, recommendation, boardReview, onReviewLesson }: {
    session: BridgeSession; error: string; dealing: boolean; onBack: () => void;
    onSelectCall: (call: BridgeCallOption) => void; onConfirm: () => void;
    guided?: boolean; onReplay?: () => void; onIndependentPlay?: () => void;
    recommendation?: GuidedHandRecommendation;
    boardReview?: BridgeBoardReview; onReviewLesson?: (action: string) => void;
  } = $props();
  let fullHand = $derived(session.fullHand);
  let bridgeAuctionCalls = $derived(session.auctionCalls);
  let bridgeAuctionSelectedCall = $derived(session.selectedCall);
  let bridgeAuctionCurrentStatus = $derived(bridgeAuctionStatus(bridgeAuctionCalls, bridgeDealerIndex(fullHand)));
  let bridgeAuctionLegalCalls = $derived(bridgeLegalCallOptions(bridgeAuctionCalls, bridgeAuctionCurrentStatus.currentSeat, bridgeDealerIndex(fullHand)));
  let bridgeAuctionReadyToPlay = $derived(bridgeAuctionCurrentStatus.complete && !bridgeAuctionCurrentStatus.passedOut);
  let bridgeAuctionActionLabel = $derived(bridgeAuctionReadyToPlay ? "Start play" : bridgeAuctionCurrentStatus.passedOut ? "Deal again" : "Make call");
  let bridgeSuggestedCall = $derived(bridgeSuggestedCallForHand(fullHand, bridgeAuctionCalls, "You", session.biddingSystem));
  let bridgeVisibleContract = $derived(bridgeFinalizeContract(bridgeAuctionCalls, fullHand));
  let bridgeAuctionSelectedCallExplanation = $derived(explainBridgeCall(bridgeAuctionSelectedCall, bridgeAuctionCalls, bridgeAuctionCurrentStatus.currentSeat, session.biddingSystem));
  let suggestionRevealed = $state(false);
  let showSuggestion = $derived(!guided || suggestionRevealed);
  let guidance = $derived(guided && !bridgeAuctionCurrentStatus.complete ? bridgeAuctionGuidance({
    playerHand: fullHand.playerHand, calls: bridgeAuctionCalls, dealer: bridgeDealerSeat(fullHand), system: session.biddingSystem
  }, bridgeAuctionSelectedCall, suggestionRevealed) : null);
  let showMoreBids = $state(false);
  let legalBids = $derived(bridgeBidOptions.filter(bid => bridgeAuctionLegalCalls.includes(bid.id)));
  let firstLevel = $derived(legalBids[0]?.level ?? 7);
  let lastCompactLevel = $derived(Math.max(4, firstLevel));
  let selectedLevel = $derived(legalBids.find(bid => bid.id === bridgeAuctionSelectedCall)?.level);
  let shownBids = $derived(bridgeBidOptions.filter(bid => !guided || bid.level >= firstLevel &&
    (showMoreBids || bid.level <= lastCompactLevel || bid.level === selectedLevel)));
  let hasMoreBids = $derived(legalBids.some(bid => bid.level > lastCompactLevel));

  onMount(() => {
    if (guided) window.scrollTo(0, 0);
  });

  function confirm() {
    if (guided) {
      showMoreBids = false;
      suggestionRevealed = false;
    }
    onConfirm();
  }

  function useSuggestion() {
    suggestionRevealed = true;
    onSelectCall(bridgeSuggestedCall);
  }
</script>

<header class="topbar table-play-topbar" class:guided-auction-topbar={guided} aria-label="Bridge auction">
  <button class="back-button" onclick={onBack} type="button">Table</button>
  <div>
    <p class="eyebrow">{guided ? "Guided Bridge" : "Contract Bridge"}</p>
    <h1>Bridge auction</h1>
  </div>
  <div class="contract-status">
    <span>{guided ? "Dealer" : `Dealer · ${opponentProfilePresentation(fullHand.opponentProfile).difficulty}`}</span>
    <strong>{bridgeSeatLabel(bridgeDealerSeat(fullHand))}</strong>
  </div>
</header>

<section class="bridge-auction-screen" class:guided-auction-screen={guided} aria-label="Bridge auction">
  <section class="lesson-panel bridge-auction-panel" class:guided-auction={guided} aria-label="Bridge bidding box">
    {#if bridgeAuctionCurrentStatus.passedOut}
      <GameResult game="Bridge" completion={guided ? null : "board"} title="Auction complete" summary="All four players passed. No contract was played and neither side scores." />
      {#if !guided}<p class="explanation">Passed-out boards do not earn stars.</p>{/if}
    {:else if !guided}
    <div class="lesson-heading">
      <p class="eyebrow">Before dummy appears</p>
      <h2>{bridgeAuctionCurrentStatus.complete ? "Auction complete" : bridgeAuctionCurrentStatus.currentSeat === "You" ? "Choose your call" : "Auction in progress"}</h2>
    </div>

    <p class="result" aria-label="Bridge bidding agreement">{bridgeSystemAgreement(session.biddingSystem)}</p>
    {/if}

    {#if guided && bridgeAuctionReadyToPlay && bridgeVisibleContract}
      <div class="guided-contract" aria-label="Bridge contract preview">
        <p class="eyebrow">Contract</p>
        <h2>{bridgeVisibleContract.label}</h2>
        <p>{bridgeSeatLabel(bridgeVisibleContract.declarer)} needs {bridgeVisibleContract.target} tricks.</p>
        <p>{bridgeControlSummary(bridgeVisibleContract)}</p>
      </div>
    {/if}

    {#if guided && bridgeAuctionCurrentStatus.complete}
      {@render guidedHistory()}
    {/if}

    {#if !guided || !bridgeAuctionCurrentStatus.complete}
    {#if guided}
      <div class="guided-hand-heading">
        <h2>Your cards</h2>
        <span>{bridgeHighCardPoints(fullHand.playerHand)} high-card points</span>
      </div>
    {:else}
    <div class="bridge-auction-metrics" aria-label="Bridge hand estimate">
      <div>
        <span>HCP</span>
        <strong>{bridgeHighCardPoints(fullHand.playerHand)}</strong>
      </div>
      <div>
        <span>Suggested</span>
        <strong>{bridgeCallLongLabel(bridgeSuggestedCall)}</strong>
      </div>
      <div>
        <span>Turn</span>
        <strong>{bridgeAuctionCurrentStatus.complete ? "Done" : bridgeSeatLabel(bridgeAuctionCurrentStatus.currentSeat)}</strong>
      </div>
      <div>
        <span>Vuln.</span>
        <strong>{bridgeVulnerabilityForHand(fullHand)}</strong>
      </div>
    </div>
    {/if}

    <CardChoiceHand
      cards={fullHand.playerHand}
      ariaLabel="Your Bridge auction hand"
      className="hand full-hand-cards bridge-auction-hand"
      cardClassName="card hand-card full-hand-card"
      readonly={guided}
      getCardClasses={() => ({ legal: false })}
      isPressed={() => false}
      onSelect={() => {}}
    />

    {#if guided}
      {@render guidedHistory()}
      <div class="auction-coach">
        <CharacterPortrait size={28} />
        <p aria-live="polite">
          {#if showSuggestion && bridgeAuctionSelectedCall === bridgeSuggestedCall}
            <span>Suggested call</span> <strong>{bridgeCallLongLabel(bridgeSuggestedCall)}</strong>
          {:else}
            <span>Selected call</span> <strong>{bridgeCallLongLabel(bridgeAuctionSelectedCall)}</strong>
          {/if}
        </p>
      </div>
    {/if}
    <div class="bridge-call-grid" aria-label="Bridge calls">
      <button
        aria-pressed={bridgeAuctionSelectedCall === "Pass"}
        class:recommended={showSuggestion && bridgeSuggestedCall === "Pass"}
        class:selected={bridgeAuctionSelectedCall === "Pass"}
        class="secondary-action"
        disabled={bridgeAuctionCurrentStatus.currentSeat !== "You" || !bridgeAuctionLegalCalls.includes("Pass")}
        onclick={() => onSelectCall("Pass")}
        type="button"
      >
        Pass
      </button>
      <button
        aria-label="Double"
        aria-pressed={bridgeAuctionSelectedCall === "Double"}
        class:recommended={showSuggestion && bridgeSuggestedCall === "Double"}
        class:selected={bridgeAuctionSelectedCall === "Double"}
        class="secondary-action"
        disabled={bridgeAuctionCurrentStatus.currentSeat !== "You" || !bridgeAuctionLegalCalls.includes("Double")}
        onclick={() => onSelectCall("Double")}
        type="button"
      >
        X
      </button>
      <button
        aria-label="Redouble"
        aria-pressed={bridgeAuctionSelectedCall === "Redouble"}
        class:recommended={showSuggestion && bridgeSuggestedCall === "Redouble"}
        class:selected={bridgeAuctionSelectedCall === "Redouble"}
        class="secondary-action"
        disabled={bridgeAuctionCurrentStatus.currentSeat !== "You" || !bridgeAuctionLegalCalls.includes("Redouble")}
        onclick={() => onSelectCall("Redouble")}
        type="button"
      >
        XX
      </button>
    </div>

    <div class="bridge-bidding-grid" id="bridge-bids" aria-label="Bridge bids">
      {#each shownBids as bid (bid.id)}
        <button
          aria-pressed={bridgeAuctionSelectedCall === bid.id}
          class:selected={bridgeAuctionSelectedCall === bid.id}
          class:recommended={showSuggestion && bridgeSuggestedCall === bid.id}
          disabled={bridgeAuctionCurrentStatus.currentSeat !== "You" || !bridgeAuctionLegalCalls.includes(bid.id)}
          onclick={() => onSelectCall(bid.id)}
          type="button"
        >
          {bid.label}
        </button>
      {/each}
    </div>
    {#if guided && hasMoreBids}
      <button class="more-bids" aria-controls="bridge-bids" aria-expanded={showMoreBids} onclick={() => { showMoreBids = !showMoreBids; }} type="button">
        {showMoreBids ? "Fewer bids" : "More bids"}
      </button>
    {/if}

    {#if !guided}
      <div class="bridge-auction-history" aria-label="Bridge auction history">
        <span>Auction</span>
        {@render calls()}
      </div>
    {/if}
    {/if}

    {#if !guided && bridgeAuctionReadyToPlay && bridgeVisibleContract}
      <div class="bridge-auction-history bridge-contract-preview" aria-label="Bridge contract preview">
        <span>Contract</span>
        <div>
          <p>
            <strong>{bridgeVisibleContract.label}</strong>
            <span>{bridgeSeatLabel(bridgeVisibleContract.declarer)} declares; {bridgeSeatLabel(bridgeVisibleContract.dummy)} is dummy.</span>
          </p>
          <p>{bridgeControlSummary(bridgeVisibleContract)}</p>
        </div>
      </div>
    {/if}

    {#if error}
      <p class="outcome warning">{error}</p>
    {/if}

    {#if bridgeAuctionCurrentStatus.passedOut}
      {#if guided && boardReview}<BridgeBoardReviewView {session} review={boardReview} />
      {:else if !guided}{#key fullHand.id}<BridgeIndependentReview {session} onLesson={onReviewLesson} />{/key}{/if}
    {/if}

    {#if !guided && bridgeAuctionSelectedCallExplanation && !bridgeAuctionReadyToPlay && bridgeAuctionCurrentStatus.currentSeat === "You"}
      <p class="bridge-call-explanation">
        Meaning: {bridgeAuctionSelectedCallExplanation}
      </p>
    {/if}

    {#if !guided || !bridgeAuctionCurrentStatus.passedOut}
    <div class="action-row">
      {#if !guided}<button class="secondary-action" onclick={onBack} type="button">Table</button>{/if}
      {#if !guided || (!bridgeAuctionCurrentStatus.complete && (!suggestionRevealed || bridgeAuctionSelectedCall !== bridgeSuggestedCall))}
      <button
        class="secondary-action"
        disabled={bridgeAuctionCurrentStatus.currentSeat !== "You" || !bridgeAuctionLegalCalls.includes(bridgeSuggestedCall)}
        onclick={useSuggestion}
        type="button"
      >
        Use suggestion
      </button>
      {/if}
      <button
        class="primary-action"
        disabled={dealing || !bridgeAuctionCurrentStatus.passedOut && !bridgeAuctionReadyToPlay && bridgeAuctionCurrentStatus.currentSeat !== "You"}
        onclick={confirm}
        type="button"
      >
        {bridgeAuctionActionLabel}
      </button>
    </div>
    {:else if onReplay && onIndependentPlay}
      <GuidedHandActions {onReplay} {onBack} {onIndependentPlay} {recommendation} />
    {/if}
    {#if guidance}
      <details class="auction-details">
        <summary>Bidding notes</summary>
        <div class="auction-notes">
          <p><strong>{formatCardText(guidance.explanation)}</strong></p>
          <p>{formatCardText(guidance.result)}</p>
          <p aria-label="Bridge bidding agreement">{formatCardText(bridgeSystemAgreement(session.biddingSystem))}</p>
          <p>{guidance.rule}</p>
          {#if guidance.lastCall}<p>{formatCardText(guidance.lastCall)}</p>{/if}
        </div>
      </details>
    {/if}
  </section>
</section>

{#snippet guidedHistory()}
  <BridgeAuctionHistory calls={bridgeAuctionCalls} dealerIndex={bridgeDealerIndex(fullHand)} vulnerability={bridgeVulnerabilityForHand(fullHand)} />
{/snippet}

{#snippet calls()}
  <div>
    {#if bridgeAuctionCalls.length === 0}
      <p><strong>{bridgeSeatLabel(bridgeAuctionCurrentStatus.currentSeat)}</strong><span>to call</span></p>
    {/if}
    {#each bridgeAuctionCalls as call}
      <p><strong>{bridgeSeatLabel(call.seat)}</strong><span>{call.call}</span></p>
    {/each}
  </div>
{/snippet}

<style>
  .guided-auction-topbar, .guided-auction-screen { width: min(100%, 520px); margin-inline: auto; }
  .guided-auction { gap: 8px; padding: 0; }
  .guided-hand-heading { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 10px; }
  .guided-hand-heading h2 { margin: 0; font-size: 1rem; }
  .guided-hand-heading span { font-size: 0.8rem; color: #dbe7d1; }
  .auction-coach { display: flex; align-items: center; gap: 8px; border-top: 1px solid #f5f1cf30; padding-top: 8px; }
  .auction-coach p { margin: 0; font-size: 0.88rem; color: #f5f1cf; }
  .auction-coach span { color: #dbe7d1; margin-right: 4px; }
  .guided-auction .action-row { display: flex; }
  .guided-auction .action-row button { flex: 1; }
  .more-bids { justify-self: end; min-height: 32px; padding: 2px 8px; background: transparent; border: 0; color: #f5f1cf; font-size: 0.8rem; font-weight: 800; }
  .auction-details { border-top: 1px solid #f5f1cf30; }
  .auction-details summary { min-height: 38px; padding: 10px 0; cursor: pointer; color: #dbe7d1; font-size: 0.85rem; font-weight: 800; }
  .auction-notes { display: grid; gap: 8px; padding: 4px 0 12px; font-size: 0.85rem; color: #dbe7d1; }
  .auction-notes p, .guided-contract p { margin: 0; line-height: 1.4; }
  .guided-contract { display: grid; gap: 8px; padding: 4px 0 8px; }
  .guided-contract h2 { margin: 0; font-size: 1.25rem; overflow-wrap: anywhere; }
  .guided-contract p:not(.eyebrow) { color: #dbe7d1; }
</style>
