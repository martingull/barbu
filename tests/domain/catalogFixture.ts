import { get } from "svelte/store";
import { createGameRoutes } from "../../src/features/gameRoutes";

export function savedShortcuts(values: Record<string, unknown>) {
  const routes = createGameRoutes({ nextSeed: () => 1, storage: () => ({
    getItem: key => values[key] ? JSON.stringify(values[key]) : null,
    setItem() { throw Error("Reading the catalog must not rewrite a save."); },
    removeItem() { throw Error("Reading the catalog must not delete a save."); }
  }) });
  return get(routes.saves);
}
