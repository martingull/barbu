import { isCatalogGameAvailable } from "../../games/catalog";
import type { CatalogAccessContext } from "../../games/tableFactory";

export type ContinueGame = { id: string; title: string; summary: string; savedAt: string };

export function continueGames(saves: readonly (ContinueGame | null)[], access: CatalogAccessContext = {}): ContinueGame[] {
  const timestamp = (value: string) => Number.isFinite(Date.parse(value)) ? Date.parse(value) : 0;
  return saves.filter((entry): entry is ContinueGame => !!entry && isCatalogGameAvailable(entry.id, access))
    .sort((a, b) => timestamp(b.savedAt) - timestamp(a.savedAt));
}
