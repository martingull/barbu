<script lang="ts">
  import TablePlaySurface from "../../components/TablePlaySurface.svelte";
  import CardChoiceHand from "../../components/CardChoiceHand.svelte";
  import CardTable from "../../components/CardTable.svelte";
  import TarotScoreBreakdown from "./TarotScoreBreakdown.svelte";
  import { tarotDealFinished, tarotLegalPlays, tarotPendingHandful, tarotSeats, tarotDealLimit, tarotMatchComplete, type TarotAction, type TarotCall, type TarotSession } from "../../domain/tarotSession";
  import { tarotDogDiscardCandidates, tarotDiscardOptions, tarotHandfulOptions, tarotLegalCalls, tarotTargets, tarotValidDiscard, tarotContract } from "../../domain/tarotContracts";
  import { tarotBidSuggestion, tarotDiscardSuggestion } from "../../domain/tarotPolicy";
  import { tarotPosition } from "../../domain/tarotSession";
  import { tarotCaptureTotals } from "../../domain/tarotScoring";
  import { tarotCardArt } from "../../presentation/tarotCardArt";
  import { compassSeatLabels } from "../../presentation/cardDisplay";
  import { signedTarotScore, sortTarotHand, tarotHandStrength, tarotTurnMessage } from "./tarotPresentation";
  import { Info, X } from "@lucide/svelte";

  let { session, selectedCardId, error, onSelect, onAction, onBack, onNext, onReplay, onNew }: {
    session: TarotSession; selectedCardId: string; error: string;
    onSelect: (id: string) => void; onAction: (action: TarotAction) => void; onBack: () => void;
    onNext: () => void; onReplay: () => void; onNew: () => void;
  } = $props();
  let hand = $derived(session.hand);
  let finished = $derived(tarotDealFinished(hand));
  let auction = $derived(hand.phase === "auction");
  let reveal = $derived(hand.phase === "dog-reveal");
  let discarding = $derived(hand.phase === "discard");
  let slam = $derived(hand.phase === "slam");
  let playing = $derived(hand.phase === "playing");
  let review = $derived(hand.phase === "review" ? hand.completedTricks.at(-1) : undefined);
  let handful = $derived(tarotPendingHandful(hand) && hand.turn === "You");
  let showBoard = $derived(playing || !!review);
  let legal = $derived(new Set(hand.turn === "You" ? tarotLegalPlays(hand) : []));
  let strength = $derived(tarotHandStrength(hand.hands.You));
  let totals = $derived(hand.contract ? tarotCaptureTotals(hand.completedTricks, hand.contract.taker) : null);
  let roles = $derived(Object.fromEntries(tarotSeats.map(seat => [seat, hand.contract?.taker === seat ? "Taker" : "Defender"])));
  let tableCards = $derived((review?.cards ?? hand.currentTrick).map(play => ({ seat: play.seat, card: tarotCardArt(play.card) })));
  let displayHand = $derived(sortTarotHand(hand.hands.You).map(tarotCardArt));
  let selectedCall = $state<TarotCall>("Pass");
  let discardIds = $state<string[]>([]);
  let information: HTMLDialogElement | undefined = $state();
  let suggestedCall = $derived(tarotBidSuggestion(tarotPosition(hand, "You")));
  let discardOptions = $derived(new Set(tarotDiscardOptions(hand.hands.You, discardIds).map(card => card.id)));
  let discardEligible = $derived(new Set(tarotDogDiscardCandidates(hand.hands.You).map(card => card.id)));
  let revealedCount = $derived(hand.revealedDog.length + hand.revealedDiscard.length + hand.handfuls.reduce((sum, h) => sum + h.cards.length, 0));
  let status = $derived(auction ? "Your call" : hand.contract?.bid ?? "No contract");
  let auctionOrder = $derived(Array.from({ length: 4 }, (_, index) => tarotSeats[(tarotSeats.indexOf(hand.dealer) + index + 1) % 4]));
  let prompt = $derived(auction ? "Choose a higher bid or pass."
    : reveal ? hand.contract?.taker === "You" ? "Everyone sees the chien before you take it." : "The taker will pick up these six cards and discard six."
    : discarding ? "Set aside six cards. Kings and bouts must stay in your hand."
    : slam ? "A chelem is a sweep of all 18 tricks. Announce only with a very strong hand; failure costs 200."
    : tarotTurnMessage(hand));

  $effect(() => {
    hand.seed; hand.phase;
    selectedCall = "Pass"; discardIds = [];
  });
  function select(id: string) {
    if (discarding) {
      if (discardIds.includes(id)) discardIds = discardIds.filter(cardId => cardId !== id);
      else if (discardOptions.has(id)) discardIds = [...discardIds, id];
    } else if (legal.has(id)) onSelect(id);
  }
</script>

<TablePlaySurface flowLayout stableFeedback mode={finished ? "result" : "play"} title="French Tarot"
  ariaLabel="French Tarot deal" statusLabel={auction ? "Auction" : "Contract"} statusValue={status}
  {onBack} showTable={showBoard} useCustomTable {tableCards} tableAriaLabel="Tarot card table"
  panelAriaLabel="Tarot turn decisions" surfaceClassName={`tarot-surface${discarding ? " tarot-discard-surface" : ""}${auction ? " tarot-auction-surface" : ""}`}>
  {#snippet summary()}
    {#if !finished}
      <div class="tarot-summary" aria-label="Tarot score and position">
        {#if showBoard && totals && hand.contract}
          <div class="tarot-stats">
            <div><span>Taker pts</span><strong>{totals.taker.halfPoints / 2}</strong></div>
            <div><span>Defense pts</span><strong>{totals.defense.halfPoints / 2}</strong></div>
            <div><span>Bouts/goal*</span><strong>{totals.taker.bouts} / {tarotTargets[totals.taker.bouts]}</strong></div>
            <div><span>Tricks</span><strong>{hand.completedTricks.length} / 18</strong></div>
          </div>
          <div class="tarot-role-row"><span>{hand.contract.taker === "You" ? "You are taker" : `You defend · ${compassSeatLabels[hand.contract.taker]} takes`}</span>
            <button class="reveal-button" type="button" title="View revealed cards and score" aria-label="Revealed cards and deal scores" onclick={() => information?.showModal()}>
              <Info size={14} /> <span>{hand.handfuls.length ? `Poignée ${hand.handfuls.at(-1)!.size}` : revealedCount ? `Shown ${revealedCount}` : `Deal ${session.dealNumber}`}</span>
            </button></div>
        {:else}
          <div class="tarot-stats">
            <div><span>Deal</span><strong>{session.scoredDeals + 1} / {tarotDealLimit}</strong></div>
            <div><span>Dealer</span><strong>{compassSeatLabels[hand.dealer]}</strong></div>
            <div><span>Your trumps</span><strong>{strength.trumps}</strong></div>
            <div><span>Your bouts</span><strong>{strength.bouts}</strong></div>
          </div>
          {#if auction}
            <div class="tarot-calls" aria-label="Tarot auction history">
              {#each auctionOrder as seat}
                <div><span>{compassSeatLabels[seat]}</span><strong>{hand.calls.find(call => call.seat === seat)?.call ?? (hand.turn === seat ? "To call" : "—")}</strong></div>
              {/each}
            </div>
          {:else}
            <p class="tarot-contract-note">{hand.contract ? `${compassSeatLabels[hand.contract.taker]} is taker · ${hand.contract.bid} ×${tarotContract(hand.contract.bid).multiplier}` : ""}</p>
          {/if}
          {#if reveal}
            <div class="tarot-public" aria-label="Revealed chien">
              <strong>Chien</strong>
              <CardChoiceHand cards={sortTarotHand(hand.revealedDog).map(tarotCardArt)} readonly
                ariaLabel="Six chien cards" className="tarot-public-cards" cardClassName="card hand-card" onSelect={() => {}} />
            </div>
          {/if}
        {/if}
      </div>
    {/if}
  {/snippet}
  {#snippet table()}
    <CardTable ariaLabel="Tarot card table" {tableCards} seatLabels={compassSeatLabels} seatRoleLabels={roles}
      pendingBySeat={playing ? { [hand.turn]: "To play" } : {}}
      winningCardId={review?.cards.find(play => play.seat === review?.winner)?.card.id} />
  {/snippet}
  {#snippet panel()}
    {#if finished}
      <TarotScoreBreakdown {session} {onNext} {onReplay} {onNew} />
    {:else}
      <p class="tarot-feedback" class:fixed-guidance={showBoard} aria-label="Tarot turn guidance" aria-live="polite">{prompt}</p>
      {#if error}<p class="warning" role="alert">{error}</p>{/if}
      {#if discarding}
        <div class="tarot-discard-tools"><strong>{discardIds.length} / 6 selected</strong>
          <button type="button" class="secondary-action" onclick={() => { discardIds = tarotDiscardSuggestion(hand.hands.You); }}>Suggest discard</button>
        </div>
      {/if}
      <CardChoiceHand cards={displayHand} ariaLabel="Your Tarot hand" className="hand full-hand-cards tarot-thumb-hand"
        cardClassName="card hand-card full-hand-card" readonly={!(discarding || playing && !handful)}
        onSelect={card => select(card.id)}
        isPressed={card => discarding ? discardIds.includes(card.id) : selectedCardId === card.id}
        getCardClasses={card => ({ legal: discarding ? discardOptions.has(card.id) : legal.has(card.id),
          illegal: discarding ? !discardEligible.has(card.id) : playing && !handful && !legal.has(card.id),
          selected: discarding ? discardIds.includes(card.id) : selectedCardId === card.id })} />
      <div class="tarot-actions" aria-label="Tarot actions">
        {#if auction}
          <div class="tarot-bids" role="group" aria-label="Tarot calls">
            {#each tarotLegalCalls(hand.contract?.bid) as call}
              <button class="secondary-action" type="button" aria-pressed={selectedCall === call} onclick={() => { selectedCall = call; }}>{call}</button>
            {/each}
          </div>
          <div class="action-row"><button class="secondary-action" type="button" onclick={() => { selectedCall = suggestedCall; }}>Suggest bid</button>
            <button class="primary-action" type="button" onclick={() => onAction({ type: "call", call: selectedCall })}>Confirm call</button></div>
        {:else if reveal}
          <div class="action-row"><button class="secondary-action" onclick={onBack} type="button">Table</button>
            <button class="primary-action" type="button" onclick={() => onAction({ type: "take-dog" })}>{hand.contract?.taker === "You" ? "Take chien" : "Continue"}</button></div>
        {:else if discarding}
          <div class="action-row"><button class="secondary-action" type="button" onclick={() => { discardIds = []; }}>Clear</button>
            <button class="primary-action" type="button" disabled={!tarotValidDiscard(hand.hands.You, discardIds)} onclick={() => onAction({ type: "discard", cardIds: discardIds })}>Set aside 6</button></div>
        {:else if slam}
          <div class="action-row"><button class="secondary-action" type="button" onclick={() => onAction({ type: "slam", announce: true })}>Announce slam</button>
            <button class="primary-action" type="button" onclick={() => onAction({ type: "slam", announce: false })}>Start play</button></div>
        {:else if handful}
          <div class="tarot-bids tarot-handful" role="group" aria-label="Poignée choices">
            <button class="secondary-action" type="button" onclick={() => onAction({ type: "handful", size: 0 })}>Skip</button>
            {#each tarotHandfulOptions(hand.hands.You) as size}
              <button class="primary-action" type="button" onclick={() => onAction({ type: "handful", size })}>Show {size}</button>
            {/each}
          </div>
        {:else}
          <div class="action-row"><button class="secondary-action" type="button" onclick={onBack}>Table</button>
            {#if review}<button class="primary-action" type="button" onclick={() => onAction({ type: "next-trick" })}>{hand.completedTricks.length === 18 ? "Score deal" : "Next trick"}</button>
            {:else}<button class="primary-action" type="button" disabled={!legal.has(selectedCardId)} onclick={() => onAction({ type: "play-card", cardId: selectedCardId })}>Play card</button>{/if}</div>
        {/if}
      </div>
    {/if}
  {/snippet}
</TablePlaySurface>

<dialog bind:this={information} class="tarot-information" aria-label="Tarot deal information">
  <header><h2>Deal {session.dealNumber}</h2><button class="secondary-action" type="button" title="Close" aria-label="Close deal information" onclick={() => information?.close()}><X size={18} /></button></header>
  <p>* Points and bouts shown on the table are from completed tricks only. The chien or discard is counted at settlement.</p>
  {#if hand.slamAnnounced}<p>{compassSeatLabels[hand.contract!.taker]} announced a chelem.</p>{/if}
  <p class="info-scores">Match: {session.scoredDeals} / {tarotDealLimit} scored deals{#if tarotMatchComplete(session)} · Complete{/if}</p>
  <div class="tarot-stats">{#each tarotSeats as seat}<div><span>{compassSeatLabels[seat]}</span><strong>{signedTarotScore(session.scores[seat])}</strong></div>{/each}</div>
  {#if !revealedCount}<p>No cards have been revealed outside the tricks.</p>{/if}
  {#if hand.revealedDog.length}
    <h3>Revealed chien</h3><CardChoiceHand cards={sortTarotHand(hand.revealedDog).map(tarotCardArt)} readonly ariaLabel="Revealed chien cards"
      className="tarot-public-cards" cardClassName="card hand-card" onSelect={() => {}} />
  {/if}
  {#if hand.revealedDiscard.length}
    <h3>Exposed discarded trumps</h3><CardChoiceHand cards={sortTarotHand(hand.revealedDiscard).map(tarotCardArt)} readonly ariaLabel="Exposed discarded trumps"
      className="tarot-public-cards" cardClassName="card hand-card" onSelect={() => {}} />
  {/if}
  {#each hand.handfuls as declaration}
    <h3>{compassSeatLabels[declaration.seat]} · Poignée {declaration.size}</h3>
    <CardChoiceHand cards={sortTarotHand(declaration.cards).map(tarotCardArt)} readonly ariaLabel={`${compassSeatLabels[declaration.seat]} handful`}
      className="tarot-public-cards" cardClassName="card hand-card" onSelect={() => {}} />
  {/each}
</dialog>

<style>
  .tarot-summary { display: grid; gap: 5px; flex: none; color: #f7faf3; }
  .tarot-stats, .tarot-calls { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 4px; }
  .tarot-stats > div, .tarot-calls > div { display: flex; flex-direction: column; min-width: 0; padding: 3px 4px; border: 1px solid #b5c0aa47; border-radius: 5px; }
  .tarot-stats span, .tarot-calls span { color: #c8d8ca; font-size: 0.65rem; line-height: 1.2; }
  .tarot-stats strong, .tarot-calls strong { color: #f7faf3; font-size: 0.85rem; line-height: 1.25; overflow-wrap: anywhere; }
  .tarot-calls strong { min-height: 2.3em; }
  .tarot-role-row { display: flex; justify-content: space-between; align-items: center; gap: 5px; font-size: 0.72rem; font-weight: 700; min-height: 25px; }
  .reveal-button { border: 1px solid #c4d1b97a; color: #f1f5e9; background: #244536; font-size: 0.72rem; border-radius: 5px; display: inline-flex; align-items: center; gap: 4px; padding: 3px 6px; flex: none; }
  .tarot-contract-note, .tarot-public strong { font-size: 0.78rem; margin: 0; }
  .tarot-public { display: grid; gap: 4px; }
  .tarot-feedback { color: #f7faf3; font-weight: 600; font-size: 0.78rem; line-height: 1.35; margin: 0; min-height: 2.7em; overflow-wrap: anywhere; }
  .fixed-guidance { height: clamp(36px, 7dvh, 58px); overflow-y: auto; overscroll-behavior: contain; }
  .tarot-discard-tools { display: flex; gap: 8px; align-items: center; justify-content: space-between; font-size: 0.8rem; color: #f7faf3; }
  .tarot-discard-tools button { padding: 4px 8px; min-height: 36px; font-size: 0.75rem; }
  .tarot-actions { display: grid; gap: 5px; margin-top: auto; }
  .tarot-bids { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 5px; }
  .tarot-bids button { min-width: 0; min-height: 38px; font-size: 0.78rem; padding: 5px 3px; overflow-wrap: anywhere; }
  .tarot-bids button[aria-pressed="true"] { background: #f5f1cf; color: #173728; }
  .tarot-handful { grid-template-columns: repeat(4,minmax(0,1fr)); }
  .tarot-handful button { min-height: 52px; }
  .tarot-actions :global(.action-row button) { min-height: 44px; }
  :global(.tarot-public-cards) { display: grid; grid-template-columns: repeat(6,minmax(0,1fr)); justify-items: center; gap: 4px; }
  :global(.tarot-public-cards .hand-card) { min-width: 0; width: 100%; max-width: 54px; padding: 0; aspect-ratio: 500 / 726; }
  :global(.app-shell.fixed-play-screen .table-play-surface.tarot-surface.flow-play.compact-play) {
    --flow-card-width: min(62px, calc((100vw - 54px) / 6), max(28px, calc((100dvh - 365px) / 5.7)));
    --flow-hand-height: calc(var(--flow-card-width) * 4.356 + 8px);
    --flow-panel-space: 92px;
    gap: 5px;
  }
  :global(.app-shell.fixed-play-screen .table-play-surface.tarot-discard-surface.flow-play.compact-play) {
    --flow-card-width: min(62px, calc((100vw - 54px) / 6), max(30px, calc((100dvh - 220px) / 6.2)));
    --flow-hand-height: calc(var(--flow-card-width) * 5.808 + 12px);
    --flow-panel-space: 132px;
  }
  :global(.app-shell.fixed-play-screen .table-play-surface.tarot-surface.flow-play.compact-play .table-play-panel) { gap: 5px; }
  :global(.app-shell.fixed-play-screen .table-play-surface.tarot-surface.flow-play.compact-play .table-play-panel .tarot-thumb-hand) {
    grid-template-columns: repeat(6,var(--flow-card-width));
    grid-template-rows: none; grid-auto-rows: calc(var(--flow-card-width) * 1.452);
    justify-content: center; align-content: end; gap: 4px;
  }
  :global(.app-shell.fixed-play-screen .tarot-surface.flow-play > .play-board-region) { flex-basis: 140px; min-height: 140px; }
  :global(.app-shell.fixed-play-screen .tarot-surface.flow-play .play-board-region .card-table.compass-table) {
    --table-card-face-width: clamp(18px, min(var(--flow-card-width), calc((100cqh - 72px) / 2.9), 16cqw), 62px);
    --table-holder-width: max(69px, calc(var(--table-card-face-width) + 14px));
  }
  :global(.app-shell.fixed-play-screen .tarot-surface .play-board-region .cardholder) { height: calc(var(--table-card-face-width) * 1.452 + 25px); grid-template-rows: calc(var(--table-card-face-width) * 1.452) 23px; padding: 0 3px; }
  :global(.app-shell.fixed-play-screen .tarot-surface .play-board-region .cardholder-label) { position: static; grid-column: 1; grid-row: 2; align-self: center; width: 100%; }
  .tarot-information { box-sizing: border-box; width: min(92vw, 450px); max-height: 85dvh; border: 1px solid #9baa93; border-radius: 8px; background: #18372a; color: #f7faf3; padding: 14px; overflow-y: auto; }
  .tarot-information::backdrop { background: #0009; }
  .tarot-information header { display: flex; justify-content: space-between; align-items: center; }
  .tarot-information header h2 { font-size: 1.15rem; margin: 0; }
  .tarot-information header button { display: grid; place-items: center; padding: 7px; }
  .tarot-information p { font-size: 0.85rem; }
  .tarot-information h3 { margin: 12px 0 5px; font-size: 0.9rem; }
</style>
