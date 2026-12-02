import { expect, test } from "@playwright/test";
import { tarotDeck, type TarotCard } from "../../src/domain/tarotDeck";
import { tarotPlayOptions, tarotTrickWinner, type TarotPlay } from "../../src/domain/tarotRules";
import { tarotTrumpDecisions, tarotWorkedTrick } from "../../src/lessons/tarot/trumping";

const deck = new Map(tarotDeck().map(card => [card.id, card]));
const hand = (...ids: TarotCard["id"][]) => ids.map(id => deck.get(id)!);
const seats = ["Right", "Tutor", "Left", "You"] as const;
const table = (...ids: TarotCard["id"][]): TarotPlay[] => hand(...ids).map((card, index) => ({ seat: seats[index], card }));

test("follow suit before looking at trumps; no obligation to beat a suit card", () => {
  expect(tarotPlayOptions(hand("2H", "T19", "3C", "EX"), table("KH", "T16"))).toMatchObject({
    duty: "follow-suit", led: "H", legalCardIds: ["2H", "EX"]
  });
});

test("without the led suit any trump is legal until another trump has been played", () => {
  expect(tarotPlayOptions(hand("3C", "T4", "T11"), table("9D", "QD", "5D"))).toMatchObject({
    duty: "trump", legalCardIds: ["T4", "T11"]
  });
  expect(tarotPlayOptions(hand("T6", "T13", "T21", "KS", "EX"), table("QH", "4H", "T9"))).toMatchObject({
    duty: "overtrump", highestTrump: 9, legalCardIds: ["T13", "T21", "EX"]
  });
});

test("beat the highest trump, not the last one; otherwise trump lower even if it loses", () => {
  const trick = table("T8", "T15", "T10");
  expect(tarotPlayOptions(hand("T12", "T19", "6C"), trick)).toMatchObject({
    led: "trump", duty: "overtrump", highestTrump: 15, legalCardIds: ["T19"]
  });
  expect(tarotPlayOptions(hand("T9", "T14", "6C"), trick)).toMatchObject({
    duty: "undertrump", legalCardIds: ["T9", "T14"]
  });
  expect(tarotPlayOptions(hand("9D", "2C"), trick)).toMatchObject({ duty: "discard", legalCardIds: ["9D", "2C"] });
});

test("ordinary tricks ignore the Excuse for the lead and the winner", () => {
  expect(tarotPlayOptions(hand("2C", "T4"), table("EX"))).toMatchObject({
    led: undefined, duty: "lead", legalCardIds: ["2C", "T4"]
  });
  expect(tarotPlayOptions(hand("2C", "T4"), table("EX", "KC"))).toMatchObject({ led: "C", legalCardIds: ["2C"] });
  expect(tarotTrickWinner(table("EX", "2C", "AC", "KS"))?.card.id).toBe("2C");
  expect(tarotTrickWinner(table("JC", "CC", "AC", "KS"))?.card.id).toBe("CC");
  expect(tarotTrickWinner(table("CC", "QC", "KC", "T1"))?.card.id).toBe("T1");
  expect(tarotTrickWinner(table("T14", "T12", "T10", "EX"))?.card.id).toBe("T14");
  expect(tarotTrickWinner(table("EX"))).toBeUndefined();
});

test("worked example and lesson positions agree with the rule engine", () => {
  expect(tarotTrickWinner(tarotWorkedTrick)?.card.id).toBe("T5");
  const steps = [...tarotTrumpDecisions, tarotTrumpDecisions[1].followUp!];
  expect(steps.map(step => tarotPlayOptions(step.hand, step.trick).legalCardIds)).toEqual([
    ["T4", "T11"], ["T13"], ["T3", "T10"], ["T19"]
  ]);
  for (const step of steps) {
    const ids = [...step.hand, ...step.trick.map(play => play.card)].map(card => card.id);
    expect(new Set(ids).size).toBe(ids.length);
  }
});
