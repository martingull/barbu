import type { Card, Seat, Suit, TableCard } from "./types";
import { shuffledCards, standardDeck } from "./deck";
import { cardRank } from "./trickTakingRules";
export type MemoryExercise = "heart-memory" | "high-card-memory" | "danger-count" | "whist-memory";
export type MemoryAnswer = number | boolean | Seat;
export type CardMemoryQuestion =
  | { kind: "count"; prompt: string; answer: number; options: number[] }
  | { kind: "specific"; prompt: string; answer: boolean; targetCard: Card };
export type WhistMemoryQuestion =
  | { kind: "trump_count"; prompt: string; answer: number; options: number[]; trumpSuit: Suit }
  | { kind: "trump_specific"; prompt: string; answer: boolean; targetCard: Card }
  | { kind: "boss_card"; prompt: string; answer: boolean; targetCard: Card; highestCard: Card }
  | { kind: "void_spotter"; prompt: string; answer: Seat; answers: Seat[]; targetSuit: Suit };
export type VoidApplicationQuestion = { kind: "void_application"; prompt: string; answer: boolean;
  opponent: "Left" | "Right"; targetSuit: Suit; trumpSuit: Suit; clue: "unaccounted" | "all-trumps-known" | "void-in-trump" };
export type WhistWinnerQuestion =
  | { kind: "winner_notice"; prompt: string; answer: boolean; targetCard: Card }
  | { kind: "winner_track"; prompt: string; answer: number; options: number[]; suit: Suit; highestCard?: Card; held: boolean }
  | { kind: "winner_apply"; prompt: string; answer: boolean; targetCard: Card; higherCard?: Card; trumpRisk: boolean };
export type MemoryQuestion = CardMemoryQuestion | WhistMemoryQuestion | VoidApplicationQuestion | WhistWinnerQuestion;
export function memoryAnswerCorrect(question: MemoryQuestion, answer: MemoryAnswer | null): boolean {
  return question.kind === "void_spotter" ? question.answers.some(seat => seat === answer) : answer === question.answer;
}

export function unplayedSuitCards(tricks: readonly TableCard[][], suit: Suit, ownCards: readonly Card[] = []) {
  const known = new Set([...tricks.flatMap(trick => trick.map(play => play.card.id)), ...ownCards.map(card => card.id)]);
  return standardDeck().filter(card => card.suit === suit && !known.has(card.id)).sort((a, b) => cardRank(a) - cardRank(b));
}

export function demonstratedVoids(tricks: readonly TableCard[][]) {
  return tricks.flatMap(trick => trick.length ? trick.filter(play => play.card.suit !== trick[0].card.suit)
    .map(play => ({ seat: play.seat, suit: trick[0].card.suit })) : []);
}
const countingRanks = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const countingSuits: Suit[] = ["C", "D", "H", "S"];
const suitNames: Record<Suit, string> = { C: "clubs", D: "diamonds", H: "hearts", S: "spades" };
export const heartMemoryCheckpoints = [3, 7, 11];
export const whistMemoryCheckpoints = [3, 7, 10];
const dangerCardMemoryConfig = {
  countPrompt: "How many queens have been played so far?",
  specificPrompt: "Has this queen been played yet?",
  countMax: 4,
  targetCards: countingSuits.map(suit => ({ id: `Q${suit}`, rank: "Q", suit, label: `Q${suit}` })),
  isTrackedCard: (card: Card) => card.rank === "Q"
};

type VoidQuestion = Extract<WhistMemoryQuestion, { kind: "void_spotter" }>;

function whistVoidQuestion(voids: ReturnType<typeof demonstratedVoids>, target: { seat: Seat; suit: Suit }): VoidQuestion {
  const answers = [...new Set(voids.filter(clue => clue.seat !== "You" && clue.suit === target.suit).map(clue => clue.seat))];
  return { kind: "void_spotter", prompt: `Choose a player whose off-suit play showed they are out of ${suitNames[target.suit]}.`,
    answer: target.seat, answers, targetSuit: target.suit };
}

export function buildWhistVoidApplication(tricks: TableCard[][], trumpSuit: Suit, ownCards: readonly Card[]) {
  const voids = demonstratedVoids(tricks);
  const target = voids.slice().reverse().find(clue => clue.suit !== trumpSuit && (clue.seat === "Left" || clue.seat === "Right")
    && unplayedSuitCards(tricks, clue.suit).length > 0);
  if (!target || (target.seat !== "Left" && target.seat !== "Right")) return null;

  const clue = voids.some(item => item.seat === target.seat && item.suit === trumpSuit) ? "void-in-trump"
    : unplayedSuitCards(tricks, trumpSuit, ownCards).length === 0 ? "all-trumps-known" : "unaccounted";
  const question: VoidApplicationQuestion = { kind: "void_application", prompt: "Can you rule out this opponent trumping the lead?",
    opponent: target.seat, trumpSuit, targetSuit: target.suit, clue, answer: clue !== "unaccounted" };
  return { recall: whistVoidQuestion(voids, target), question };
}

export function buildWhistMemoryQuestion(tricks: TableCard[][], trumpSuit: Suit, seed: number): WhistMemoryQuestion {
  const seenCards = tricks.flatMap((trick) => trick.map((play) => play.card));
  const trumpSeen = seenCards.filter((card) => card.suit === trumpSuit).length;

  const voids = demonstratedVoids(tricks);

  const voidSpotterValid = voids.filter(v => v.seat !== "You").length > 0;
  const lastTrick = tricks.at(-1);
  const ledSuit = lastTrick ? lastTrick[0].card.suit : null;
  const allSuitCards = ledSuit ? countingRanks.map(rank => ({ id: `${rank}${ledSuit}`, rank, suit: ledSuit, label: `${rank}${ledSuit}` })) : [];
  const unplayed = ledSuit ? unplayedSuitCards(tricks, ledSuit) : [];
  const bossCardValid = ledSuit !== null && ledSuit !== trumpSuit && unplayed.length > 0;

  const availableKinds = ["trump_count", "trump_specific"];
  if (bossCardValid) availableKinds.push("boss_card");
  if (voidSpotterValid) availableKinds.push("void_spotter");

  const kind = availableKinds[seed % availableKinds.length];

  if (kind === "void_spotter") {
    const targetVoid = voids.filter(v => v.seat !== "You")[seed % voids.filter(v => v.seat !== "You").length];
    return whistVoidQuestion(voids, targetVoid);
  } else if (kind === "boss_card") {
    const boss = unplayed.at(-1)!;
    const positive = Math.floor(seed / availableKinds.length) % 2 === 0;
    const alternatives = allSuitCards.filter(card => card.id !== boss.id);
    const targetCard = positive ? boss : alternatives[seed % alternatives.length];

    return {
      kind: "boss_card",
      prompt: `Is this the highest ${suitNames[boss.suit].toLowerCase()} card that has not been played yet?`,
      answer: targetCard.id === boss.id,
      targetCard,
      highestCard: boss
    };
  } else if (kind === "trump_count") {
    return {
      kind: "trump_count",
      prompt: `How many ${suitNames[trumpSuit]} trumps have appeared?`,
      answer: trumpSeen,
      options: countOptions(trumpSeen, seed, 13),
      trumpSuit
    };
  } else {
    const allTrumps = countingRanks.map((rank) => ({ id: `${rank}${trumpSuit}`, rank, suit: trumpSuit as Suit, label: `${rank}${trumpSuit}` }));
    const targetCard = allTrumps[(seed + trumpSeen) % allTrumps.length];
    return {
      kind: "trump_specific",
      prompt: "Has this trump been played so far?",
      answer: seenCards.some((card) => card.id === targetCard.id),
      targetCard
    };
  }
}


export function buildTrumpMemoryQuestion(tricks: TableCard[][], seed: number): CardMemoryQuestion {
  const seenCards = tricks.flatMap((trick) => trick.map((play) => play.card));
  const trumpSeen = seenCards.filter((card) => card.suit === "H").length;

  if (seed % 2 === 0) {
    return {
      kind: "count",
      prompt: "How many hearts have been played so far?",
      answer: trumpSeen,
      options: countOptions(trumpSeen, seed, 13)
    };
  }

  const hearts = countingRanks.map((rank) => ({ id: `${rank}H`, rank, suit: "H" as Suit, label: `${rank}H` }));
  const targetCard = hearts[(seed + trumpSeen) % hearts.length];

  return {
    kind: "specific",
    prompt: "Has this heart been played so far?",
    answer: seenCards.some((card) => card.id === targetCard.id),
    targetCard
  };
}


export function whistWinnerFocus(ownCards: readonly Card[], trumpSuit: Suit): Suit {
  const sideCards = ownCards.filter(card => card.suit !== trumpSuit);
  const longest = (suit: Suit) => sideCards.filter(card => card.suit === suit).length;
  return sideCards.length ? [...countingSuits].sort((a, b) => longest(b) - longest(a))[0] : trumpSuit;
}

export function buildWhistWinnerQuestion(stage: "notice" | "track" | "apply", tricks: readonly TableCard[][],
  ownCards: readonly Card[], focus: Suit, trumpSuit: Suit, seed: number): WhistWinnerQuestion {
  const remaining = unplayedSuitCards(tricks, focus);
  if (stage === "notice") {
    const highCards = standardDeck().filter(card => card.suit === focus).reverse();
    const targetCard = highCards.find(card => !ownCards.some(held => held.id === card.id)) ?? highCards[0];
    return { kind: "winner_notice", prompt: "Has this card been played yet?",
      answer: !remaining.some(card => card.id === targetCard.id), targetCard };
  }
  const highestCard = remaining.at(-1);
  const targetCard = [...ownCards].sort((a, b) => Number(b.suit === focus) - Number(a.suit === focus)
    || Number(a.suit === trumpSuit) - Number(b.suit === trumpSuit) || cardRank(b) - cardRank(a))[0];
  if (stage === "apply" && targetCard) {
    const higherCard = unplayedSuitCards(tricks, targetCard.suit, ownCards).at(-1);
    const threat = higherCard && cardRank(higherCard) > cardRank(targetCard) ? higherCard : undefined;
    return { kind: "winner_apply", prompt: "If you lead this card, can a higher card of the same suit beat it?",
      targetCard, higherCard: threat, answer: Boolean(threat),
      trumpRisk: targetCard.suit !== trumpSuit && unplayedSuitCards(tricks, trumpSuit, ownCards).length > 0 };
  }
  const answer = highestCard ? cardRank(highestCard) : 0;
  const center = answer || 14;
  const alternatives = countingRanks.map((_, i) => i + 2).filter(rank => rank !== center)
    .sort((a, b) => Math.abs(a - center) - Math.abs(b - center)).slice(0, 4);
  const ranks = [center, ...shuffledCards(alternatives, seed).slice(0, 2)].sort((a, b) => b - a);
  return { kind: "winner_track", prompt: `Which is the highest ${suitNames[focus].slice(0, -1)} still unplayed, including cards in your hand?`,
    answer, options: [...ranks, 0],
    suit: focus, highestCard, held: Boolean(highestCard && ownCards.some(card => card.id === highestCard.id))
  };
}


export function buildDangerMemoryQuestion(tricks: TableCard[][], seed: number): CardMemoryQuestion {
  const seenCards = tricks.flatMap((trick) => trick.map((play) => play.card));
  const dangerSeen = seenCards.filter(dangerCardMemoryConfig.isTrackedCard).length;
  const checkpointIndex = Math.max(0, heartMemoryCheckpoints.indexOf(tricks.length));

  if ((seed + checkpointIndex) % 2 === 0) {
    return {
      kind: "count",
      prompt: dangerCardMemoryConfig.countPrompt,
      answer: dangerSeen,
      options: countOptions(dangerSeen, seed, dangerCardMemoryConfig.countMax)
    };
  }

  const targetCard = dangerCardMemoryConfig.targetCards[(seed + checkpointIndex * 2) % dangerCardMemoryConfig.targetCards.length];

  return {
    kind: "specific",
    prompt: dangerCardMemoryConfig.specificPrompt,
    answer: seenCards.some((card) => card.id === targetCard.id),
    targetCard
  };
}

export function countOptions(answer: number, seed: number, max: number) {
  const offsets = seed % 2 === 0 ? [-2, -1, 0, 1] : [-1, 0, 1, 2];
  const options = offsets.map((offset) => Math.max(0, Math.min(max, answer + offset)));

  for (let value = 0; new Set(options).size < 4 && value <= max; value += 1) {
    options.push(value);
  }

  return Array.from(new Set(options)).slice(0, 4).sort((left, right) => left - right);
}
