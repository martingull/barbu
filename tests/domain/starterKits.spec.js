import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { standardDeck } from "../../src/domain/deck";
import { legalCards } from "../../src/domain/trickTakingRules";
import { bestMeldLayout, rummyMelds } from "../../src/domain/rummyMelds";
import { gameAccess } from "../../src/games/accessPolicy";
import { ginRummyDef } from "../../src/games/ginRummy";
import { whistDef } from "../../src/games/whist";

const config = JSON.parse(readFileSync(new URL("../../docs/marketing/starter-kits.json", import.meta.url), "utf8"));
const cardsFor = group => group.cards.map(({ id }) => {
  const card = standardDeck().find(card => card.id === id);
  expect(card, `Unknown card ${id}`).toBeDefined();
  return card;
});

test("club starter sheets recommend existing free-game lessons", () => {
  for (const sheet of config.sheets) {
    expect(gameAccess(sheet.id)).toBe("Free");
    const definition = sheet.id === "whist" ? whistDef : ginRummyDef;
    for (const lesson of sheet.lessons) expect(definition.learnSteps.map(step => step.title)).toContain(lesson);
    for (const group of sheet.groups) for (const card of group.cards) {
      const resolved = cardsFor({ cards: [card] })[0];
      const rankName = ({ A: "ace", J: "jack", Q: "queen", K: "king" })[resolved.rank] ?? resolved.rank;
      const suitName = { C: "clubs", D: "diamonds", H: "hearts", S: "spades" }[resolved.suit];
      expect(card.artwork).toBe(`${rankName}_of_${suitName}.png`);
    }
  }
});

test("Whist starter example must follow clubs, not play the heart ace", () => {
  const sheet = config.sheets.find(sheet => sheet.id === "whist");
  const [lead, good, illegal] = sheet.groups.map(cardsFor);
  expect(legalCards([...good, ...illegal], lead[0].suit)).toEqual(good);
});

test("Gin Rummy starter examples are a legal set and run with no deadwood", () => {
  const sheet = config.sheets.find(sheet => sheet.id === "gin-rummy");
  for (const [index, group] of sheet.groups.entries()) {
    const cards = cardsFor(group);
    expect(rummyMelds(cards).map(meld => meld.kind)).toContain(index === 0 ? "set" : "run");
    expect(bestMeldLayout(cards).points).toBe(0);
  }
});
