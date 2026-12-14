import { shuffledCards, standardDeck } from "./deck";
import { countOptions, demonstratedVoids, unplayedSuitCards } from "./cardCountingQuestions";
import { cardRank, trickWinner } from "./trickTakingRules";
import type { Card, Seat, Suit, TableCard } from "./types";
import type { OpponentProfile } from "./opponentProfiles";

export const memoryChallengeAction = "read-the-table";
export const voidChallengeAction = "whos-out";
export const countChallengeAction = "trump-count";
export const memoryChallengeActions = [memoryChallengeAction, voidChallengeAction, countChallengeAction] as const;
export type MemoryChallengeAction = typeof memoryChallengeActions[number];
export function isMemoryChallengeAction(action: string): action is MemoryChallengeAction {
  return memoryChallengeActions.some(candidate => candidate === action);
}
export const memoryChallengeLength = 5;
export const memoryChallengeTricks: Record<OpponentProfile, number> = { jack: 1, dame: 2, barbu: 3 };
const seats: Seat[] = ["Tutor", "Right", "You", "Left"];
export const voidChoiceSeats = ["Tutor", "Right", "Left"] as const;
const suits: Suit[] = ["C", "D", "H", "S"];

export type MemoryLeadPosition = { kind: "lead"; choices: Card[]; tricks: TableCard[][] };
export type MemoryVoidPosition = { kind: "void"; suit: Suit; tricks: TableCard[][] };
export type MemoryCountPosition = { kind: "count"; suit: Suit; groups: Card[][]; options: number[] };
export type MemoryChallengePosition = MemoryLeadPosition | MemoryVoidPosition | MemoryCountPosition;
export type MemoryChallengeAnswer = { choice: string; correct: boolean };
export type MemoryChallenge<P extends MemoryChallengePosition = MemoryChallengePosition> = {
  profile: OpponentProfile; positions: P[]; index: number; observation: number;
  phase: "observe" | "choose" | "feedback" | "complete"; answers: MemoryChallengeAnswer[];
};

function playOrder(leader: Seat) {
  return seats.map((_, offset) => seats[(seats.indexOf(leader) + offset) % seats.length]);
}

function buildJackTrick(seed: number, deck: Card[], [target, other]: Card[]): TableCard[] {
  function pair(choice: Card, leaveHigherUnplayed: boolean) {
    const suit = shuffledCards(deck.filter(card => card.suit === choice.suit), seed ^ 0x9e3779b9);
    const higher = suit.filter(card => cardRank(card) > cardRank(choice));
    const played = leaveHigherUnplayed ? higher.slice(1) : higher;
    return [...played, ...suit.filter(card => cardRank(card) < cardRank(choice))].slice(0, 2);
  }

  const safe = pair(target, false);
  const risky = pair(other, true);
  // South must follow the lead and win. Two other-suit discards make it
  // possible for the established suit to be either the led suit or the discard suit.
  const layout = Math.imul(seed ^ 0x2c1b3c6d, 0x9e3779b9) >>> 0;
  const targetLeads = (layout & 0x80000000) === 0;
  const led = (targetLeads ? safe : risky).sort((a, b) => cardRank(b) - cardRank(a));
  const discards = targetLeads ? risky : safe;
  const [follower] = shuffledCards(seats.filter(seat => seat !== "You"), seed ^ 0x85ebca6b);
  const leader = (layout & 0x40000000) === 0 ? "You" : follower;
  let discardIndex = 0;
  return playOrder(leader).map(seat => ({
    seat, card: seat === "You" ? led[0] : seat === follower ? led[1] : discards[discardIndex++]
  }));
}

function buildLeadPosition(seed: number, profile: OpponentProfile): MemoryLeadPosition {
  const [target, other, filler] = shuffledCards(suits, seed);
  const ranks = profile === "jack" ? ["K", "Q"] : profile === "dame" ? ["Q", "J", "K"] : ["10", "J", "Q"];
  const rank = shuffledCards(ranks, seed ^ 0x45d9f3b)[0];
  const deck = standardDeck();
  const choices = [target, other].map(suit => deck.find(card => card.suit === suit && card.rank === rank)!);
  const displayChoices = shuffledCards(choices, seed ^ 0x27d4eb2d);
  if (profile === "jack") return { kind: "lead", choices: displayChoices, tricks: [buildJackTrick(seed, deck, choices)] };

  const value = cardRank(choices[0]);
  const groups = [target, other, ...(profile === "barbu" ? [filler] : [])];
  let leader = seats[(seed >>> 0) % seats.length];
  const tricks = shuffledCards(groups, seed ^ 0x2c1b3c6d).map((suit, index) => {
    const available = deck.filter(card => card.suit === suit && !choices.some(choice => choice.id === card.id));
    const shuffled = shuffledCards(available, seed ^ Math.imul(index + 1, 0x9e3779b9));
    const higher = shuffled.filter(card => cardRank(card) > value);
    // Exactly one candidate is established. The other suit retains a higher card.
    const required = suit === target ? higher : suit === other ? higher.slice(1) : [];
    const eligible = suit === filler ? shuffled : shuffled.filter(card => cardRank(card) < value);
    const cards = [...required, ...eligible.slice(0, 4 - required.length)];
    const order = playOrder(leader);
    const played = shuffledCards(cards, seed ^ Math.imul(index + 1, 0x85ebca6b));
    if (index === groups.length - 1) {
      const high = played.reduce((best, card, i) => cardRank(card) > cardRank(played[best]) ? i : best, 0);
      const south = order.indexOf("You");
      [played[high], played[south]] = [played[south], played[high]];
    }
    const trick = order.map((seat, i) => ({ seat, card: played[i] }));
    leader = trickWinner(trick)!.seat;
    return trick;
  });
  return { kind: "lead", choices: displayChoices, tricks };
}

function buildVoidPosition(seed: number, profile: OpponentProfile): MemoryVoidPosition {
  const count = memoryChallengeTricks[profile];
  const [discardSuit, ...ledSuits] = shuffledCards(suits, seed);
  const voidSeats = shuffledCards(voidChoiceSeats, seed ^ 0x27d4eb2d).slice(0, count);
  const deck = standardDeck();
  const discardCards = shuffledCards(deck.filter(card => card.suit === discardSuit), seed ^ 0x45d9f3b);
  let [leader] = shuffledCards(seats.filter(seat => seat !== voidSeats[0]), seed ^ 0x2c1b3c6d);
  const tricks = ledSuits.slice(0, count).map((suit, index) => {
    const trickSeed = seed ^ Math.imul(index + 1, 0x9e3779b9);
    const voidSeat = voidSeats[index];
    const cards = shuffledCards(deck.filter(card => card.suit === suit), trickSeed).slice(0, 3)
      .sort((a, b) => cardRank(b) - cardRank(a));
    // A trick's winner leads next, so the next void seat must not win this trick.
    const order = playOrder(leader);
    const following = shuffledCards(order.filter(seat => seat !== voidSeat), trickSeed ^ 0x85ebca6b);
    const winner = following.find(seat => seat !== voidSeats[index + 1])!;
    const followers = following.filter(seat => seat !== winner);
    const trick = order.map(seat => ({ seat, card: seat === voidSeat ? discardCards[index]
      : seat === winner ? cards[0] : cards[followers.indexOf(seat) + 1] }));
    leader = winner;
    return trick;
  });
  const questionIndex = (Math.imul(seed ^ 0xf16b29c3, 0x9e3779b9) >>> 16) % count;
  return { kind: "void", suit: ledSuits[questionIndex], tricks };
}

function buildCountPosition(seed: number, profile: OpponentProfile): MemoryCountPosition {
  const groupCount = memoryChallengeTricks[profile];
  const suit = profile === "jack" ? "H" : shuffledCards(suits, seed ^ 0x45d9f3b)[0];
  const deck = shuffledCards(standardDeck(), seed ^ 0x85ebca6b);
  const cardCount = groupCount * 4;
  // Deliberately vary density, so higher levels include sparse and crowded groups.
  const maxTarget = Math.min(cardCount, groupCount * 2 + 2);
  const target = (Math.imul(seed ^ 0x27d4eb2d, 0x9e3779b9) >>> 16) % (maxTarget + 1);
  const cards = shuffledCards([
    ...deck.filter(card => card.suit === suit).slice(0, target),
    ...deck.filter(card => card.suit !== suit).slice(0, cardCount - target)
  ], seed ^ 0x2c1b3c6d);
  return { kind: "count", suit, groups: Array.from({ length: groupCount }, (_, index) => cards.slice(index * 4, index * 4 + 4)),
    options: countOptions(target, seed, cardCount) };
}

export function countMemoryEvidence(position: MemoryCountPosition) {
  return position.groups.map(group => group.filter(card => card.suit === position.suit).length);
}

export function countMemoryReplay(position: MemoryCountPosition, choice?: string) {
  let total = 0;
  const steps = countMemoryEvidence(position).map(added => {
    total += added;
    return { added, total };
  });
  const matchedGroup = choice === String(total) ? 0 : steps.map(step => String(step.total)).lastIndexOf(choice ?? "") + 1;
  return { steps, total, matchedGroup };
}

export function voidMemoryEvidence(position: MemoryVoidPosition) {
  const trick = position.tricks.find(trick => trick[0].card.suit === position.suit);
  const clue = trick && demonstratedVoids([trick])[0];
  const discard = clue && trick?.find(play => play.seat === clue.seat);
  return trick && discard ? { trick, discard } : undefined;
}

export function playedHigherCards(position: MemoryLeadPosition, card: Card): Card[] {
  return position.tricks.flatMap(trick => trick
    .filter(play => play.card.suit === card.suit && cardRank(play.card) > cardRank(card))
    .map(play => play.card));
}

export function outstandingHigherCards(position: MemoryLeadPosition, card: Card): Card[] {
  return unplayedSuitCards(position.tricks, card.suit, position.choices).filter(other => cardRank(other) > cardRank(card));
}

function startChallenge<P extends MemoryChallengePosition>(
  seed: number, profile: OpponentProfile, buildPosition: (seed: number, profile: OpponentProfile) => P
): MemoryChallenge<P> {
  return { profile, positions: Array.from({ length: memoryChallengeLength }, (_, i) => buildPosition((seed + Math.imul(i + 1, 0x9e3779b9)) >>> 0, profile)),
    index: 0, observation: 0, phase: "observe", answers: [] };
}

export function startMemoryChallenge(seed: number, profile: OpponentProfile) {
  return startChallenge(seed, profile, buildLeadPosition);
}

export function startVoidChallenge(seed: number, profile: OpponentProfile) {
  return startChallenge(seed, profile, buildVoidPosition);
}

export function startCountChallenge(seed: number, profile: OpponentProfile) {
  return startChallenge(seed, profile, buildCountPosition);
}

export function memoryObservationCount(position: MemoryChallengePosition) {
  return position.kind === "count" ? position.groups.length : position.tricks.length;
}

export function advanceMemoryChallenge<P extends MemoryChallengePosition>(session: MemoryChallenge<P>): MemoryChallenge<P> {
  if (session.phase === "observe") return session.observation + 1 < memoryObservationCount(session.positions[session.index])
    ? { ...session, observation: session.observation + 1 } : { ...session, phase: "choose" };
  if (session.phase !== "feedback") return session;
  return session.index + 1 === session.positions.length ? { ...session, phase: "complete" }
    : { ...session, index: session.index + 1, observation: 0, phase: "observe" };
}

export function chooseMemoryAnswer<P extends MemoryChallengePosition>(session: MemoryChallenge<P>, choice: string): MemoryChallenge<P> {
  if (session.phase !== "choose") return session;
  const position = session.positions[session.index];
  let correct: boolean;
  if (position.kind === "lead") {
    const card = position.choices.find(candidate => candidate.id === choice);
    if (!card) return session;
    correct = outstandingHigherCards(position, card).length === 0;
  } else if (position.kind === "void") {
    if (!voidChoiceSeats.some(seat => seat === choice)) return session;
    correct = voidMemoryEvidence(position)?.discard.seat === choice;
  } else {
    if (!position.options.some(option => String(option) === choice)) return session;
    correct = String(countMemoryEvidence(position).reduce((total, count) => total + count, 0)) === choice;
  }
  return { ...session, phase: "feedback", answers: [...session.answers, { choice, correct }] };
}

export function memoryChallengeScore(session: MemoryChallenge): number { return session.answers.filter(answer => answer.correct).length; }
export function memoryChallengeStars(score: number): number { return score === memoryChallengeLength ? 3 : score >= 4 ? 2 : score >= 2 ? 1 : 0; }

export type MemoryChallengeRecord = { best: number; rounds: number; perfect: number };
export type MemoryChallengeRecords = Partial<Record<OpponentProfile, MemoryChallengeRecord>>;
export function recordMemoryChallenge(records: MemoryChallengeRecords, session: MemoryChallenge): MemoryChallengeRecords {
  if (session.phase !== "complete") return records;
  const score = memoryChallengeScore(session);
  const old = records[session.profile] ?? { best: 0, rounds: 0, perfect: 0 };
  return { ...records, [session.profile]: { best: Math.max(old.best, score), rounds: old.rounds + 1, perfect: old.perfect + Number(score === memoryChallengeLength) } };
}
