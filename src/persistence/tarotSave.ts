import { tarotBids, tarotHandfulSizes } from "../domain/tarotContracts";
import { tarotDeck } from "../domain/tarotDeck";
import { createTarotSession, tarotSeats, transitionTarotSession, type TarotSession, type TarotAction } from "../domain/tarotSession";
import type { Seat } from "../domain/types";
import { createSaveStore, type SaveStorage } from "./saveStore";

export const tarotSaveKey = "barbu.savedTarotRun.v1";
export type SavedTarotRun = { version: 1; savedAt: string; initialSeed: number; initialDealer: Seat; events: TarotAction[];
  scores: Record<Seat, number>; dealNumber: number; scoredDeals: number };
const natural = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0;
const ids = new Set(tarotDeck().map(card => card.id as string));
function validAction(value: unknown): value is TarotAction {
  if (!value || typeof value !== "object") return false;
  const a = value as Record<string, unknown>;
  const keys = Object.keys(a).length;
  switch (a.type) {
    case "take-dog": case "next-trick": return keys === 1;
    case "call": return keys === 2 && (a.call === "Pass" || tarotBids.some(bid => bid === a.call));
    case "discard": return keys === 2 && Array.isArray(a.cardIds) && a.cardIds.length === 6
      && new Set(a.cardIds).size === 6 && a.cardIds.every(id => typeof id === "string" && ids.has(id));
    case "slam": return keys === 2 && typeof a.announce === "boolean";
    case "handful": return keys === 2 && (a.size === 0 || tarotHandfulSizes.some(size => size === a.size));
    case "play-card": return keys === 2 && typeof a.cardId === "string" && ids.has(a.cardId);
    case "next-deal": return keys === 2 && natural(a.seed);
    default: return false;
  }
}

export function saveTarotSession(session: TarotSession, savedAt: string): SavedTarotRun {
  return { version: 1, savedAt, initialSeed: session.initialSeed, initialDealer: session.initialDealer,
    events: structuredClone(session.events), scores: { ...session.scores }, dealNumber: session.dealNumber, scoredDeals: session.scoredDeals };
}
export function restoreTarotSession(save: SavedTarotRun): TarotSession {
  return save.events.reduce(transitionTarotSession, createTarotSession(save.initialSeed, save.initialDealer));
}
export function normalizeTarotSave(value: unknown): SavedTarotRun | null {
  if (!value || typeof value !== "object") return null;
  const save = value as SavedTarotRun;
  if (save.version !== 1 || !natural(save.initialSeed) || !tarotSeats.includes(save.initialDealer)
    || typeof save.savedAt !== "string" || !Number.isFinite(Date.parse(save.savedAt))
    || !Array.isArray(save.events) || save.events.length > 20000 || !save.events.every(validAction)) return null;
  try { return saveTarotSession(restoreTarotSession(save), save.savedAt); } catch { return null; }
}
export const createTarotSaveStore = (storage: () => SaveStorage | undefined) => createSaveStore(tarotSaveKey, normalizeTarotSave, storage);
