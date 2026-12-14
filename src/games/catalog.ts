import { registry } from "./index";
import { gameAccess, hasReleasedGameAccess } from "./accessPolicy";
import type { CatalogEntry, CatalogCategory, CatalogAccessContext, CatalogGroup } from "./tableFactory";

export type HomeTab = { id: string; label: string };
export const gameCatalogTab = { id: "games", label: "Learn a game" } as const;

export function getHomeTabs(context: CatalogAccessContext = {}): HomeTab[] {
  return [gameCatalogTab, ...registry.getAll().flatMap(({ table, catalog }) =>
    catalog.homeTab && isCatalogGameAvailable(table.id, context)
      ? [{ id: table.id, label: catalog.homeTab }] : [])];
}

export function isGamePreview(id: string): boolean {
  const flags: Record<string, string | undefined> = {
    canasta: import.meta.env?.VITE_CANASTA_PREVIEW,
    euchre: import.meta.env?.VITE_EUCHRE_PREVIEW,
    cribbage: import.meta.env?.VITE_CRIBBAGE_PREVIEW,
    tarot: import.meta.env?.VITE_TAROT_PREVIEW
  };
  return (import.meta.env?.DEV === true && Object.hasOwn(flags, id)
      && (flags[id] === "1" || typeof location !== "undefined" && new URL(location.href).searchParams.get("preview") === id))
    || (gameAccess(id) === "Premium" && import.meta.env?.MODE === "canasta-internal" && import.meta.env?.TAURI_ENV_PLATFORM === "ios");
}

const groups = [
  {
    id: "hearts-contracts",
    title: "Hearts & changing contracts",
    summary: "Avoid penalties, then try a new objective each hand."
  },
  {
    id: "partners-tricks",
    title: "Partners & tricks",
    summary: "Work together, from winning tricks to bidding contracts."
  },
  {
    id: "rummy",
    title: "Rummy games",
    summary: "Collect sets and runs. Choose what to keep and discard."
  },
  {
    id: "adding-games",
    title: "Combinations & counting",
    summary: "Make fifteens, pairs and runs. Every point counts."
  }
] satisfies { id: CatalogGroup; title: string; summary: string }[];

export function getCatalogCategories(context: CatalogAccessContext = {}): CatalogCategory[] {
  const definitions = registry.getAll();
  return groups.map(group => {
    const entries: CatalogEntry[] = [];
    for (const { table, catalog } of definitions) {
      if (catalog.group !== group.id) continue;
      const access = gameAccess(table.id);
      const preview = isGamePreview(table.id);
      if (!preview && access !== "Free" && !(access === "Premium" && context.premiumAvailable)) continue;
      entries.push({ id: table.id, family: table.family, title: catalog.title, card: catalog.card,
        summary: catalog.summary, access, preview, status: "Ready" });
    }
    return { ...group, entries };
  }).filter(group => group.entries.length);
}

export function isCatalogGameAvailable(id: string, context: CatalogAccessContext = {}, now = Date.now()): boolean {
  if (!registry.get(id)) return false;
  return isGamePreview(id) || ((gameAccess(id) === "Free" || !!context.premiumAvailable)
    && hasReleasedGameAccess(id, context.customer, now));
}
