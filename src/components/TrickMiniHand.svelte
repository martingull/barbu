<script lang="ts">
  import TrickMiniHandSurface from "./TrickMiniHandSurface.svelte";
  import type { ReviewedHand, ReviewedHandEvent } from "../domain/reviewedHand";
  import type { Snippet } from "svelte";
  import type { Card, CompletedHandTrick, FullHandState, TableCard, Seat } from "../domain/types";
  import type { LearningCharacterId } from "../presentation/learningCharacters";

  let { session, title, eyebrow, gameName, coach, total, priorTricks = 0, highlightLegal = false, isPenalty,
    prompt, correctionFor, explain, onRetry, onBack, onTransition, tableView, surfaceClassName = "", activeHand, handLabel = "Your mini-hand", seatLabels }: {
    session: ReviewedHand; title: string; eyebrow?: string; gameName: string; coach: LearningCharacterId; total: number;
    priorTricks?: number; highlightLegal?: boolean; isPenalty?: (card: Card) => boolean;
    prompt: (hand: FullHandState, number: number) => string;
    correctionFor?: (hand: FullHandState) => string;
    onRetry?: () => void;
    tableView?: Snippet<[TableCard[], boolean, string | undefined]>;
    surfaceClassName?: string; activeHand?: { cards: Card[]; legalCardIds: string[] }; handLabel?: string;
    seatLabels?: Partial<Record<Seat, string>>;
    explain: (trick: CompletedHandTrick, number: number) => string;
    onBack: () => void; onTransition: (event: ReviewedHandEvent) => void;
  } = $props();
  let hand = $derived(session.fullHand);
  let playable = $derived(activeHand ?? { cards: hand.playerHand, legalCardIds: hand.legalCardIds });
  let reviewed = $derived(session.fullHandReviewTrickCount);
  let trick = $derived(hand.completedTricks[reviewed - 1]);
  let number = $derived((reviewed || hand.trickNumber) - priorTricks);
  let tableCards = $derived(trick?.cards ?? hand.currentTrick);
  let winner = $derived(trick?.cards.find(play => play.seat === trick.winner)?.card.id);
  let penaltyCards = $derived(trick && isPenalty ? trick.cards.filter(play => isPenalty?.(play.card)).map(play => play.card.id) : []);
</script>

<TrickMiniHandSurface {title} {eyebrow} {gameName} {coach} {total} {number} reviewed={!!reviewed} {tableCards}
  {winner} {penaltyCards} {playable} {handLabel} {surfaceClassName} {tableView} {highlightLegal} {seatLabels}
  message={trick ? explain(trick, number) : prompt(hand, number)} correctionText={correctionFor?.(hand) ?? hand.prompt}
  {onBack} {onRetry} {onTransition} />
