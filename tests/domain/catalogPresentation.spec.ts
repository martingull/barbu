import { savedShortcuts } from "./catalogFixture";
import { expect, test } from "@playwright/test";
import { continueGames } from "../../src/features/catalog/catalogPresentation";
import { getCatalogCategories, getHomeTabs, isCatalogGameAvailable } from "../../src/games/catalog";
import { createHeartsSession } from "../../src/domain/heartsSession";
import { createWhistSession } from "../../src/domain/whistSession";
import { createSpadesSession } from "../../src/domain/spadesSession";
import { createBridgeSession } from "../../src/domain/bridgeSession";
import { createBarbuSession } from "../../src/domain/barbuSession";
import { saveHeartsSession, heartsSaveKey } from "../../src/persistence/heartsSave";
import { saveWhistSession, whistSaveKey } from "../../src/persistence/whistSave";
import { saveSpadesSession, spadesSaveKey } from "../../src/persistence/spadesSave";
import { saveBridgeSession, bridgeSaveKey } from "../../src/persistence/bridgeSave";
import { saveBarbuSession, barbuSaveKey } from "../../src/persistence/barbuSave";
import { createCanastaSession } from "../../src/domain/canastaSession";
import { saveCanastaSession, canastaSaveKey } from "../../src/persistence/canastaSave";

test("learning collections contain each ready game once without changing its family", () => {
  const categories = getCatalogCategories();
  expect(categories.map(category => [category.id, category.entries.map(entry => entry.id)])).toEqual([
    ["hearts-contracts", ["hearts", "barbu"]],
    ["partners-tricks", ["whist", "spades", "bridge", "belote"]],
    ["rummy", ["gin-rummy"]]
  ]);
  const entries = categories.flatMap(category => category.entries);
  expect(new Set(entries.map(entry => entry.id)).size).toBe(entries.length);
  expect(entries.every(entry => entry.status === "Ready")).toBe(true);
  expect(entries.find(entry => entry.id === "bridge")?.family).toBe("Bridge");
  expect(entries.find(entry => entry.id === "spades")?.family).toBe("Whist");
  expect(categories.every(category => category.title && category.summary)).toBe(true);
});

test("Card Counting has one home tab, no game list entry, and stays available", () => {
  expect(getHomeTabs()).toEqual([{ id: "games", label: "Learn a game" }, { id: "card-counting", label: "Card Counting" }]);
  expect(getCatalogCategories().flatMap(category => category.entries).some(game => game.id === "card-counting")).toBe(false);
  expect(isCatalogGameAvailable("card-counting")).toBe(true);
});

test("unavailable games do not appear in resume shortcuts or lose their saves", () => {
  const saved = {
    [canastaSaveKey]: saveCanastaSession(createCanastaSession(3), "2026-09-29T10:00:00Z")
  };
  const before = structuredClone(saved);
  expect(continueGames(savedShortcuts(saved))).toEqual([]);
  expect(saved).toEqual(before);
});

test("home orders validated saves by recency without changing them", () => {
  const saved = {
    [heartsSaveKey]: saveHeartsSession(createHeartsSession(1), "2026-09-25T10:00:00Z"),
    [whistSaveKey]: saveWhistSession(createWhistSession(1), "2026-09-25T11:00:00Z"),
    [spadesSaveKey]: saveSpadesSession(createSpadesSession(1), "legacy"),
    [bridgeSaveKey]: saveBridgeSession(createBridgeSession(1), "2026-09-25T12:00:00Z"),
    [barbuSaveKey]: saveBarbuSession(createBarbuSession(1), "")
  };
  const before = structuredClone(saved);
  const entries = continueGames(savedShortcuts(saved));
  expect(entries.map(entry => entry.id)).toEqual(["bridge", "whist", "hearts", "barbu", "spades"]);
  expect(entries.every(entry => entry.title && entry.summary)).toBe(true);
  expect(saved).toEqual(before);
  expect(continueGames(savedShortcuts({ ...saved, [bridgeSaveKey]: null })).map(entry => entry.id)).not.toContain("bridge");
  expect(continueGames(savedShortcuts({}))).toEqual([]);
});
