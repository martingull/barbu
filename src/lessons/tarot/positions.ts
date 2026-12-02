import { tarotDeck, type TarotCard } from "../../domain/tarotDeck";
import type { TarotPlay } from "../../domain/tarotRules";
import type { Seat } from "../../domain/types";
import type { DrillResult } from "../drillDecision";

type CardId = TarotCard["id"];
const deck = new Map(tarotDeck().map(card => [card.id, card]));
const playOrder: readonly Seat[] = ["Right", "Tutor", "Left", "You"];

export function hand(...ids: CardId[]) {
  return ids.map(id => {
    const card = deck.get(id);
    if (!card) throw Error(`Unknown Tarot card: ${id}`);
    return card;
  });
}

export function trick(...ids: CardId[]): TarotPlay[] {
  return hand(...ids).map((card, index) => ({ seat: playOrder[index], card }));
}

type Prompt = { title: string; prompt: string; explanation: string; followUp?: TarotLessonStep };
export type TarotLessonStep = Prompt & (
  | { kind: "play"; trick: TarotPlay[]; hand: TarotCard[] }
  | { kind: "question"; options: readonly string[]; correct: string; reason: DrillResult["reason"]; trick?: TarotPlay[]; cards?: TarotCard[] }
  | { kind: "identify"; cards: TarotCard[]; correct: CardId; reason: DrillResult["reason"] }
);
