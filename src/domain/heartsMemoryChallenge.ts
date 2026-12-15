import { standardDeck } from "./deck";
import { heartsPoints } from "./heartsRules";
import { trickWinner } from "./trickTakingRules";
import type { Card, Seat, TableCard } from "./types";

export const heartsMemoryAction = "dodge-the-points";
const kinds = ["queen", "void", "last-heart", "safe-suit", "moon"] as const;
export const heartsMemoryLength = kinds.length;
const seats: Seat[] = ["You", "Left", "Tutor", "Right"];
export const heartsMemoryOpponents = ["Left", "Tutor", "Right"] as const;

type RoundKind = typeof kinds[number];
type Trick = { cards: TableCard[]; winner: Seat };
type Hands = Record<Seat, Card[]>;
type CardIds = Record<Seat, string>;
type ObservedPosition = {
  tricks: [Trick, Trick];
  hands: Hands;
};
export type HeartsMemoryPosition = ObservedPosition & (
  | { kind: Exclude<RoundKind, "moon"> }
  | { kind: "moon"; decisionTrick: TableCard[] }
);
export type HeartsMemoryRun = {
  rounds: HeartsMemoryPosition[];
  round: number;
  observation: number;
  phase: "watch" | "choose" | "review" | "complete";
  answers: { choice: string; correct: boolean }[];
};
const deck = new Map(standardDeck().map(card => [card.id, card]));
const card = (id: string) => deck.get(id)!;

function trick(lead: Seat, ids: CardIds): Trick {
  const cards = seats.map((_, i) => seats[(seats.indexOf(lead) + i) % seats.length])
    .map(seat => ({ seat, card: card(ids[seat]) }));
  return { cards, winner: trickWinner(cards)!.seat };
}

function hands(ids: Record<Seat, string[]>): Hands {
  return { You: ids.You.map(card), Left: ids.Left.map(card), Tutor: ids.Tutor.map(card), Right: ids.Right.map(card) };
}

function buildPosition(kind: RoundKind, seed: number): HeartsMemoryPosition {
  const clueSeat = heartsMemoryOpponents[seed % 3];
  const queenSeen = seed % 2 === 0;
  const lastHeartSeen = Math.floor(seed / 2) % 2 === 0;
  const lastHeart = `${["7", "8", "9"][Math.floor(seed / 4) % 3]}H`;
  const low = seed % 2 === 0 ? "2" : "3";
  if (kind === "safe-suit") {
    const [riskySuit, safeSuit] = seed % 2 === 0 ? ["C", "D"] : ["D", "C"];
    const risky: CardIds = { You: `Q${riskySuit}`, Left: `9${riskySuit}`, Tutor: `10${riskySuit}`, Right: `J${riskySuit}` };
    risky[clueSeat] = "7S";
    const safe: CardIds = { You: `K${safeSuit}`, Left: `5${safeSuit}`, Tutor: `6${safeSuit}`, Right: `7${safeSuit}` };
    const after = {
      You: ["AC", "AD"], Left: [`5${riskySuit}`, `8${safeSuit}`],
      Tutor: [`6${riskySuit}`, `9${safeSuit}`], Right: [`7${riskySuit}`, `10${safeSuit}`]
    };
    after[clueSeat][0] = lastHeart;
    const order = lastHeartSeen ? [risky, safe] : [safe, risky];
    return { kind, tricks: [trick("You", order[0]), trick("You", order[1])], hands: hands(after) };
  }
  if (kind === "moon") {
    // East starts with 24 points. The next two hearts decide whether anyone
    // can take all 26; the solution depends on who wins the observed penalty.
    const first = trick("You", { You: "4S", Left: "KS", Tutor: "6H", Right: lastHeartSeen ? "AS" : "JS" });
    const second = trick(first.winner, { You: "9D", Left: "AD", Tutor: "2D", Right: "4D" });
    const decisionTrick = [
      { seat: "Left", card: card("6C") }, { seat: "Tutor", card: card(lastHeart) }, { seat: "Right", card: card("KC") }
    ] satisfies TableCard[];
    return { kind, tricks: [first, second], decisionTrick,
      hands: hands({ You: ["AC", "2C"], Left: ["3C"], Tutor: ["7D"], Right: ["8S"] }) };
  }
  const suit = kind === "last-heart" ? "C" : "S";
  const opening: Record<Seat, string> = { You: `4${suit}`, Left: `9${suit}`, Tutor: `10${suit}`, Right: `J${suit}` };
  const after: Record<Seat, string[]> = {
    You: [`A${suit}`, `${low}${suit}`],
    Left: [`6${suit}`, "5D"],
    Tutor: [`7${suit}`, "6D"],
    Right: [`8${suit}`, "7D"]
  };
  if (kind === "queen") {
    if (queenSeen) opening[clueSeat] = "QS";
    else after[clueSeat][0] = "QS";
  } else if (kind === "void") {
    opening[clueSeat] = "7C";
    after.You[1] = "3C";
    after[clueSeat][0] = lastHeart;
  } else {
    opening[clueSeat] = lastHeartSeen ? lastHeart : "7S";
    after[clueSeat][0] = lastHeartSeen ? "8S" : lastHeart;
  }
  const first = trick("You", opening);
  const second = trick(first.winner, { You: "AD", Left: "2D", Tutor: "3D", Right: "4D" });
  return { kind, tricks: [first, second], hands: hands(after) };
}

export function heartsMemoryVoid(position: HeartsMemoryPosition) {
  for (const [index, trick] of position.tricks.entries()) {
    const suit = trick.cards[0].card.suit;
    const play = trick.cards.find(play => play.card.suit !== suit);
    if (play) return { index, suit, play };
  }
}

export function heartsMemoryEvidence(position: HeartsMemoryPosition): TableCard | undefined {
  const played = position.tricks.flatMap(trick => trick.cards);
  if (position.kind === "queen") return played.find(play => heartsPoints(play.card) === 13);
  if (position.kind === "last-heart") return played.find(play => heartsPoints(play.card) === 1);
  if (position.kind === "moon") {
    const penaltyTrick = position.tricks.find(trick => trick.cards.some(play => heartsPoints(play.card) > 0))!;
    return penaltyTrick.cards.find(play => play.seat === penaltyTrick.winner);
  }
  return heartsMemoryVoid(position)?.play;
}

export function heartsMemoryAnswer(position: HeartsMemoryPosition): string {
  if (position.kind === "safe-suit") {
    const voidSuit = heartsMemoryVoid(position)!.suit;
    return position.hands.You.find(card => card.suit !== voidSuit)!.id;
  }
  if (position.kind === "moon") {
    const moonPossible = heartsMemoryEvidence(position)?.seat === "Right";
    return position.hands.You.find(card => {
      const wins = trickWinner([...position.decisionTrick, { seat: "You", card }])?.seat === "You";
      return wins === moonPossible;
    })!.id;
  }
  const evidence = heartsMemoryEvidence(position);
  return position.kind === "void" ? evidence!.seat : position.hands.You[evidence ? 0 : 1].id;
}

export function startHeartsMemory(seed: number): HeartsMemoryRun {
  const normalized = seed >>> 0;
  return { rounds: kinds.map(kind => buildPosition(kind, normalized)), round: 0, observation: 0, phase: "watch", answers: [] };
}

export function answerHeartsMemory(run: HeartsMemoryRun, choice: string): HeartsMemoryRun {
  const position = run.rounds[run.round];
  if (run.phase !== "choose" || !(position.kind === "void"
    ? heartsMemoryOpponents.some(seat => seat === choice) : position.hands.You.some(card => card.id === choice))) return run;
  return { ...run, phase: "review", answers: [...run.answers, { choice, correct: choice === heartsMemoryAnswer(position) }] };
}

export function advanceHeartsMemory(run: HeartsMemoryRun): HeartsMemoryRun {
  if (run.phase === "watch") return run.observation === 0
    ? { ...run, observation: 1 } : { ...run, phase: "choose" };
  if (run.phase !== "review") return run;
  return run.round + 1 === run.rounds.length ? { ...run, phase: "complete" }
    : { ...run, round: run.round + 1, observation: 0, phase: "watch" };
}
