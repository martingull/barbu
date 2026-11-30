<script lang="ts">
  import CardMiniHandSurface from "../../components/CardMiniHandSurface.svelte";
  import { createCanastaPileMiniHand } from "../../domain/canastaMiniHand";
  import { initialCanastaMinimum } from "../../domain/canastaRules";
  import { canastaPickupPair, transitionCanastaSession, type CanastaAction } from "../../domain/canastaSession";
  import { canastaPileMiniHand } from "../../games/canasta";
  import { formatCardList } from "../../presentation/cardDisplay";
  import type { CustomExerciseContext } from "../featureServices";
  import CanastaCards from "./CanastaCards.svelte";
  import CanastaMeldEditor from "./CanastaMeldEditor.svelte";

  let { context }: { context: CustomExerciseContext } = $props();
  const initial = createCanastaPileMiniHand();
  let session = $state.raw(initial), pair = $state<string[]>([]), editor = $state(false), error = $state("");
  let done = $derived(session.hand.sides[0].opened);
  const pile = initial.hand.discards;
  function act() {
    if (done) { context.onComplete(); return; }
    try { canastaPickupPair(session.hand, pair); editor = true; error = ""; }
    catch (cause) { error = (cause as Error).message; }
  }
  function confirm(action: CanastaAction) {
    if (action.type !== "pickup") return false;
    session = transitionCanastaSession(session, action);
    return true;
  }
</script>
<CardMiniHandSurface title={canastaPileMiniHand.title} gameName="Canasta" stage={done ? "2 of 2" : "1 of 2"}
  boardLabel={done ? "Your king meld" : "Top discard"} cards={done ? session.hand.sides[0].melds.find(m => m.rank === "K")!.cards : pile.slice(-1)}
  facts={[["Opening", done ? "Made" : String(initialCanastaMinimum(session.scores[0]))], ["Cards in pile", String(session.hand.discards.length)]]}
  prompt={done ? "You took the pile" : "Which pair matches the discard?"} coach={context.coach} {error}
  message={done ? `The top king joined your pair. The buried cards, ${formatCardList(pile.slice(0, -1))}, are now in your hand.` : "Choose two natural kings. They let you match the pile, but your team still needs an opening from hand."}
  actionLabel={done ? "Finish mini-hand" : "Build opening"} disabled={!done && pair.length !== 2} onAction={act} onBack={context.onBack}>
  {#snippet hand()}
    <CanastaCards cards={session.hand.hands[0]} selected={done ? [] : pair} readonly={done}
      onSelect={c => { error = ""; pair = pair.includes(c.id) ? pair.filter(id => id !== c.id) : [...pair.slice(-1), c.id]; }} />
  {/snippet}
</CardMiniHandSurface>
{#if editor}<CanastaMeldEditor {session} pickup lesson={{ pair, hint: "Stage three fours (15 points), then the three aces with the joker (110). The pile's king doesn't count." }}
  onConfirm={confirm} onClose={() => { editor = false; }} />{/if}
