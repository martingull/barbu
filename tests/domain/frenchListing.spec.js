import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { freeGameIds, monetizationPolicy } from "../../src/games/accessPolicy";

const listing = JSON.parse(readFileSync(new URL("../../docs/store-assets/google-play/listing-fr-FR.draft.json", import.meta.url), "utf8"));
const freeNames = {
  barbu: "Barbu", belote: "Belote", "gin-rummy": "Gin Rummy", hearts: "Hearts",
  whist: "Whist", spades: "Spades", bridge: "Bridge", "card-counting": "Card Counting I"
};
const premiumNames = { canasta: "Canasta américaine moderne", euchre: "Euchre", cribbage: "Cribbage" };
const paragraphs = listing.fullDescription.split("\n\n");
const freeSection = paragraphs.find(text => text.startsWith("HUIT TABLES GRATUITES\n"));
const premiumSection = paragraphs.find(text => text.startsWith("BARBU PREMIUM, EN OPTION\n"));

test("French listing is a text-only locale draft within Google's field limits", () => {
  expect(Object.keys(listing).sort()).toEqual(["language", "title", "shortDescription", "fullDescription"].sort());
  expect(listing.language).toBe("fr-FR");
  for (const [field, maximum] of [["title", 30], ["shortDescription", 80], ["fullDescription", 4000]]) {
    expect(listing[field].trim()).toBe(listing[field]);
    expect([...listing[field]].length).toBeGreaterThan(0);
    expect([...listing[field]].length).toBeLessThanOrEqual(maximum);
  }
});

test("French draft separates every free table from the current Premium catalog", () => {
  expect(Object.keys(freeNames).sort()).toEqual([...freeGameIds].sort());
  expect(Object.keys(premiumNames).sort()).toEqual([...monetizationPolicy.premiumGameIds].sort());
  expect(freeGameIds).toHaveLength(8);
  expect(freeSection).toBeDefined();
  expect(premiumSection).toBeDefined();
  expect(freeSection.split("\n").filter(line => line.startsWith("- "))).toHaveLength(freeGameIds.length);
  expect(premiumSection.split("\n").filter(line => line.startsWith("- "))).toHaveLength(monetizationPolicy.premiumGameIds.length);
  for (const name of Object.values(freeNames)) {
    expect(freeSection).toContain(`- ${name}`);
    expect(premiumSection).not.toContain(`- ${name} :`);
  }
  for (const name of Object.values(premiumNames)) {
    expect(premiumSection).toContain(`- ${name} :`);
    expect(freeSection).not.toContain(`- ${name}`);
  }
});

test("Barbu-first French copy describes the actual training and Belote profiles", () => {
  expect(listing.title).toMatch(/^Barbu :/);
  expect(listing.shortDescription).toMatch(/^Barbu, belote, bridge :/);
  expect(paragraphs[1]).toMatch(/^Apprenez le Barbu/);
  expect(freeSection.indexOf("- Barbu")).toBeLessThan(freeSection.indexOf("- Belote"));
  expect(listing.fullDescription).toContain("sept contrats dans un ordre fixe, dont Domino");
  expect(listing.fullDescription).toContain("pas d'une partie complète de Barbu avec choix des contrats");
  expect(freeSection).toContain("Sans annonces de suites ni de carrés ; ce n'est pas la coinche");
  expect(freeSection).toContain("sans mode de partie indépendant");
  expect(freeSection).toContain("Standard American Foundation et Acol Foundation");
});

test("French copy discloses English content, regional subscriptions and single-player limits", () => {
  expect(listing.shortDescription).toContain("Contenu en anglais.");
  expect(paragraphs[0]).toContain("Les menus, les leçons, les parties guidées et les règles dans Barbu sont en anglais.");
  expect(premiumSection).toContain("Dans les pays où l'abonnement est proposé");
  expect(listing.fullDescription).toContain("Premium n'est pas nécessaire pour les tables gratuites");
  expect(listing.fullDescription).toContain("se renouvelle automatiquement sauf résiliation via Google Play");
  expect(listing.fullDescription).toContain("vérifier l'accès Premium");
  expect(listing.fullDescription).toContain("pas de multijoueur en ligne");
  expect(listing.fullDescription).toContain("pas un annuaire vérifié par Barbu");
});
