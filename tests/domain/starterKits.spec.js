import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { standardDeck } from "../../src/domain/deck";
import { legalCards } from "../../src/domain/trickTakingRules";
import { bestMeldLayout, rummyMelds } from "../../src/domain/rummyMelds";
import { registry } from "../../src/games";
import { gameAccess } from "../../src/games/accessPolicy";
import { bridgeLearningSteps } from "../../src/lessons/bridge/learning";

const config = JSON.parse(readFileSync(new URL("../../docs/marketing/starter-kits.json", import.meta.url), "utf8"));
const cardsFor = group => group.cards.map(({ id }) => {
  const card = standardDeck().find(card => card.id === id);
  expect(card, `Unknown card ${id}`).toBeDefined();
  return card;
});

test("club starter sheets recommend existing free-game lessons", () => {
  for (const sheet of config.sheets) {
    expect(gameAccess(sheet.id)).toBe("Free");
    const definition = registry.get(sheet.id);
    expect(definition, `Unknown game ${sheet.id}`).toBeDefined();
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

test("Bridge starter choice matches The Dummy lesson and follows suit from North only", () => {
  const sheet = config.sheets.find(sheet => sheet.id === "bridge");
  const ids = cards => cards.map(card => card.id);
  const [lead, north, south] = sheet.groups.map(cardsFor);
  const [workedExample, separateHands] = bridgeLearningSteps("dummy");
  expect(workedExample.scenarioId).toBe("bridge-dummy-follow");
  expect(ids(lead)).toEqual(ids(workedExample.trick.tableBeforeChoice.map(play => play.card)));
  expect(ids(north)).toEqual(ids(workedExample.trick.hand));
  expect(ids(workedExample.referenceHand.cards)).toEqual(expect.arrayContaining(ids(south)));
  expect(ids(legalCards(north, lead[0].suit))).toEqual(workedExample.trick.legalCardIds);
  expect(workedExample.trick.legalCardIds).toEqual(["AH", "2H"]);
  expect(separateHands.title).toBe("Separate hands");
  expect(sheet.practice[1]).toContain(separateHands.title);
});
