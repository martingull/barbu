import { shuffledCards, standardDeck } from "./deck";
import { unplayedSuitCards } from "./cardCountingQuestions";
import { cardRank, trickWinner } from "./trickTakingRules";
import type { Card, Seat, Suit, TableCard } from "./types";
import type { OpponentProfile } from "./opponentProfiles";

export const memoryChallengeAction = "read-the-table";
export const memoryChallengeLength = 5;
export const memoryChallengeTricks: Record<OpponentProfile, number> = { jack: 1, dame: 2, barbu: 3 };
const seats: Seat[] = ["Tutor", "Right", "You", "Left"];
const suits: Suit[] = ["C", "D", "H", "S"];

export type MemoryChallengePosition = { choices: Card[]; tricks: TableCard[][] };
export type MemoryChallengeAnswer = { cardId: string; correct: boolean };
export type MemoryChallenge = {
  profile: OpponentProfile; positions: MemoryChallengePosition[]; index: number; observation: number;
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

function buildPosition(seed: number, profile: OpponentProfile): MemoryChallengePosition {
  const [target, other, filler] = shuffledCards(suits, seed);
  const ranks = profile === "jack" ? ["K", "Q"] : profile === "dame" ? ["Q", "J", "K"] : ["10", "J", "Q"];
  const rank = shuffledCards(ranks, seed ^ 0x45d9f3b)[0];
  const deck = standardDeck();
  const choices = [target, other].map(suit => deck.find(card => card.suit === suit && card.rank === rank)!);
  const displayChoices = shuffledCards(choices, seed ^ 0x27d4eb2d);
  if (profile === "jack") return { choices: displayChoices, tricks: [buildJackTrick(seed, deck, choices)] };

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
  return { choices: displayChoices, tricks };
}

export function playedHigherCards(position: MemoryChallengePosition, card: Card): Card[] {
  return position.tricks.flatMap(trick => trick
    .filter(play => play.card.suit === card.suit && cardRank(play.card) > cardRank(card))
    .map(play => play.card));
}

export function outstandingHigherCards(position: MemoryChallengePosition, card: Card): Card[] {
  return unplayedSuitCards(position.tricks, card.suit, position.choices).filter(other => cardRank(other) > cardRank(card));
}

export function startMemoryChallenge(seed: number, profile: OpponentProfile): MemoryChallenge {
  return { profile, positions: Array.from({ length: memoryChallengeLength }, (_, i) => buildPosition((seed + Math.imul(i + 1, 0x9e3779b9)) >>> 0, profile)),
    index: 0, observation: 0, phase: "observe", answers: [] };
}

export function advanceMemoryChallenge(session: MemoryChallenge): MemoryChallenge {
  if (session.phase === "observe") return session.observation + 1 < session.positions[session.index].tricks.length
    ? { ...session, observation: session.observation + 1 } : { ...session, phase: "choose" };
  if (session.phase !== "feedback") return session;
  return session.index + 1 === session.positions.length ? { ...session, phase: "complete" }
    : { ...session, index: session.index + 1, observation: 0, phase: "observe" };
}

export function chooseMemoryLead(session: MemoryChallenge, cardId: string): MemoryChallenge {
  if (session.phase !== "choose") return session;
  const position = session.positions[session.index];
  const card = position.choices.find(candidate => candidate.id === cardId);
  if (!card) return session;
  return { ...session, phase: "feedback", answers: [...session.answers, { cardId, correct: outstandingHigherCards(position, card).length === 0 }] };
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
