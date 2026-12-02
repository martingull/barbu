import { shuffledCards } from "./deck";
import { tarotDeck, type TarotCard } from "./tarotDeck";
import { tarotContract, tarotLegalCalls, tarotValidDiscard, tarotHandfulCards, tarotHandfulOptions, type TarotBid, type TarotHandfulSize } from "./tarotContracts";
import { tarotPlayOptions, type TarotPlay } from "./tarotRules";
import { scoreTarotDeal, tarotDealTrickWinner, type TarotDealResult, type TarotHandful, type TarotTrick } from "./tarotScoring";
import type { Seat } from "./types";

// With South at the bottom, anticlockwise is South, East, North, West.
export const tarotSeats = ["You", "Right", "Tutor", "Left"] as const satisfies Seat[];
export const nextTarotSeat = (seat: Seat): Seat => tarotSeats[(tarotSeats.indexOf(seat) + 1) % 4];
export const tarotDealLimit = 4;
export type TarotCall = "Pass" | TarotBid;
export type TarotAction = { type: "call"; call: TarotCall } | { type: "take-dog" } | { type: "discard"; cardIds: string[] }
  | { type: "slam"; announce: boolean } | { type: "handful"; size: TarotHandfulSize | 0 }
  | { type: "play-card"; cardId: string } | { type: "next-trick" } | { type: "next-deal"; seed: number };
export type TarotPhase = "auction" | "dog-reveal" | "discard" | "slam" | "playing" | "review" | "complete" | "passed-out" | "petit-sec";
export type TarotHand = {
  seed: number; dealer: Seat; turn: Seat; phase: TarotPhase; hands: Record<Seat, TarotCard[]>;
  dog: TarotCard[]; discard: TarotCard[]; revealedDog: TarotCard[]; revealedDiscard: TarotCard[];
  calls: { seat: Seat; call: TarotCall }[]; contract: { taker: Seat; bid: TarotBid } | null; petitSec: Seat | null;
  slamAnnounced: boolean; handfulDecisions: Seat[]; handfuls: TarotHandful[];
  currentTrick: TarotPlay[]; completedTricks: TarotTrick[]; result: TarotDealResult | null;
};
export type TarotSession = { initialSeed: number; initialDealer: Seat; events: TarotAction[]; hand: TarotHand;
  scores: Record<Seat, number>; dealNumber: number; scoredDeals: number };
const validSeed = (seed: number) => Number.isSafeInteger(seed) && seed >= 0;
const mapSeats = <T>(create: (seat: Seat) => T) => Object.fromEntries(tarotSeats.map(seat => [seat, create(seat)])) as Record<Seat, T>;
export const tarotMatchComplete = (session: TarotSession) => session.scoredDeals >= tarotDealLimit;
export const tarotDealFinished = (hand: TarotHand) => ["complete", "passed-out", "petit-sec"].includes(hand.phase);
export const tarotPendingHandful = (hand: TarotHand) => hand.phase === "playing" && hand.completedTricks.length === 0
  && !hand.handfulDecisions.includes(hand.turn) && tarotHandfulOptions(hand.hands[hand.turn]).length > 0;
export const tarotLegalPlays = (hand: TarotHand): string[] => hand.phase === "playing" && !tarotPendingHandful(hand)
  ? tarotPlayOptions(hand.hands[hand.turn], hand.currentTrick).legalCardIds : [];

export function tarotPetitSec(hand: readonly TarotCard[]) {
  return hand.some(card => card.id === "T1") && hand.filter(card => card.kind !== "suited").length === 1;
}

function deal(seed: number, dealer: Seat): TarotHand {
  if (!validSeed(seed) || !tarotSeats.includes(dealer)) throw Error("Invalid Tarot deal.");
  const deck = shuffledCards(tarotDeck(), seed), hands = mapSeats((): TarotCard[] => []), dog: TarotCard[] = [];
  let cursor = 0, turn = nextTarotSeat(dealer);
  for (let packet = 0; packet < 24; packet++) {
    hands[turn].push(...deck.slice(cursor, cursor + 3)); cursor += 3;
    // Six single chien cards between packets, never at either end of the deck.
    if (packet % 4 === 1) dog.push(deck[cursor++]);
    turn = nextTarotSeat(turn);
  }
  const petitSec = tarotSeats.find(seat => tarotPetitSec(hands[seat])) ?? null;
  return { seed, dealer, turn: nextTarotSeat(dealer), phase: petitSec ? "petit-sec" : "auction", hands, dog, discard: [],
    revealedDog: [], revealedDiscard: [], calls: [], contract: null, petitSec, slamAnnounced: false, handfulDecisions: [],
    handfuls: [], currentTrick: [], completedTricks: [], result: null };
}

export function createTarotSession(seed: number, dealer: Seat = tarotSeats[seed % 4]): TarotSession {
  return { initialSeed: seed, initialDealer: dealer, events: [], hand: deal(seed, dealer), scores: mapSeats(() => 0), dealNumber: 1, scoredDeals: 0 };
}

export function transitionTarotSession(session: TarotSession, action: TarotAction): TarotSession {
  if (tarotMatchComplete(session)) throw Error("This Tarot match is complete.");
  if (action.type === "next-deal") {
    if (!tarotDealFinished(session.hand)) throw Error("Finish this deal first.");
    return { ...session, hand: deal(action.seed, nextTarotSeat(session.hand.dealer)), dealNumber: session.dealNumber + 1,
      events: [...session.events, { ...action }] };
  }
  const hand: TarotHand = { ...session.hand, hands: mapSeats(seat => [...session.hand.hands[seat]]),
    calls: [...session.hand.calls], currentTrick: [...session.hand.currentTrick],
    completedTricks: [...session.hand.completedTricks], handfulDecisions: [...session.hand.handfulDecisions], handfuls: [...session.hand.handfuls] };
  const seat = hand.turn;
  switch (action.type) {
    case "call":
      if (hand.phase !== "auction" || !tarotLegalCalls(hand.contract?.bid).some(call => call === action.call)) throw Error("Choose a legal higher bid or pass.");
      hand.calls.push({ seat, call: action.call });
      if (action.call !== "Pass") hand.contract = { taker: seat, bid: action.call };
      hand.turn = nextTarotSeat(seat);
      if (hand.calls.length === 4) {
        if (!hand.contract) hand.phase = "passed-out";
        else {
          hand.turn = hand.contract.taker;
          hand.phase = tarotContract(hand.contract.bid).dog === "pick-up" ? "dog-reveal" : "slam";
          if (hand.phase === "dog-reveal") hand.revealedDog = [...hand.dog];
        }
      }
      break;
    case "take-dog":
      if (hand.phase !== "dog-reveal" || !hand.contract) throw Error("The chien is not available.");
      hand.hands[seat].push(...hand.dog);
      hand.dog = [];
      hand.phase = "discard";
      break;
    case "discard": {
      if (hand.phase !== "discard" || !tarotValidDiscard(hand.hands[seat], action.cardIds)) throw Error("Choose six eligible cards. Keep kings and bouts; discard trumps only when unavoidable.");
      const selected = new Set(action.cardIds);
      hand.discard = hand.hands[seat].filter(card => selected.has(card.id));
      hand.revealedDiscard = hand.discard.filter(card => card.kind === "trump");
      hand.hands[seat] = hand.hands[seat].filter(card => !selected.has(card.id));
      hand.phase = "slam";
      break;
    }
    case "slam":
      if (hand.phase !== "slam" || !hand.contract || typeof action.announce !== "boolean") throw Error("Slam can only be announced before play.");
      hand.slamAnnounced = action.announce;
      hand.turn = action.announce ? hand.contract.taker : nextTarotSeat(hand.dealer);
      hand.phase = "playing";
      break;
    case "handful":
      if (!tarotPendingHandful(hand)) throw Error("A handful must be announced before your first card.");
      if (action.size !== 0) hand.handfuls.push({ seat, size: action.size, cards: tarotHandfulCards(hand.hands[seat], action.size) });
      hand.handfulDecisions.push(seat);
      break;
    case "play-card": {
      if (!hand.contract || !tarotLegalPlays(hand).includes(action.cardId)) throw Error("Choose a legal card and complete any pending announcement.");
      const card = hand.hands[seat].find(card => card.id === action.cardId)!;
      hand.hands[seat] = hand.hands[seat].filter(candidate => candidate.id !== card.id);
      hand.currentTrick.push({ seat, card });
      if (hand.currentTrick.length === 4) {
        const winner = tarotDealTrickWinner(hand.currentTrick, hand.completedTricks, hand.contract.taker)!;
        hand.completedTricks.push({ cards: hand.currentTrick, winner: winner.seat });
        hand.currentTrick = []; hand.turn = winner.seat; hand.phase = "review";
      } else hand.turn = nextTarotSeat(seat);
      break;
    }
    case "next-trick":
      if (hand.phase !== "review" || !hand.contract) throw Error("There is no completed trick to advance.");
      if (hand.completedTricks.length === 18) {
        hand.phase = "complete";
        hand.result = scoreTarotDeal(hand.contract.bid, hand.contract.taker, hand.completedTricks,
          hand.discard.length ? hand.discard : hand.dog, hand.handfuls, hand.slamAnnounced);
      } else hand.phase = "playing";
      break;
    default: throw Error("Unknown Tarot action.");
  }
  const event = action.type === "discard" ? { ...action, cardIds: [...action.cardIds] } : { ...action };
  return { ...session, hand, events: [...session.events, event],
    scores: hand.result ? mapSeats(seat => session.scores[seat] + hand.result!.awarded[seat]) : session.scores,
    scoredDeals: session.scoredDeals + (hand.result ? 1 : 0) };
}

export function replayTarotDeal(session: TarotSession) {
  let boundary = session.events.length - 1;
  while (boundary >= 0 && session.events[boundary].type !== "next-deal") boundary--;
  return session.events.slice(0, boundary + 1).reduce(transitionTarotSession, createTarotSession(session.initialSeed, session.initialDealer));
}

export type TarotPosition = { viewer: Seat; hand: TarotCard[]; dealer: Seat; turn: Seat; phase: TarotPhase;
  contract: TarotHand["contract"]; calls: TarotHand["calls"]; currentTrick: TarotPlay[]; completedTricks: TarotTrick[];
  revealedDog: TarotCard[]; revealedDiscard: TarotCard[]; handfuls: TarotHandful[]; slamAnnounced: boolean; cardsRemaining: Record<Seat, number> };
export function tarotPosition(hand: TarotHand, viewer: Seat): TarotPosition {
  return structuredClone({ viewer, hand: hand.hands[viewer], dealer: hand.dealer, turn: hand.turn, phase: hand.phase,
    contract: hand.contract, calls: hand.calls, currentTrick: hand.currentTrick, completedTricks: hand.completedTricks,
    revealedDog: hand.revealedDog, revealedDiscard: hand.revealedDiscard, handfuls: hand.handfuls, slamAnnounced: hand.slamAnnounced,
    cardsRemaining: mapSeats(seat => hand.hands[seat].length) });
}
