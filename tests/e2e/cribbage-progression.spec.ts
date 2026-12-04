import { expect, test } from "@playwright/test";
import { advanceCribbageOpponent, createCribbageSession, cribbageComplete, cribbageSuggestion, transitionCribbageSession } from "../../src/domain/cribbage";
import { cribbageMatchPerformance } from "../../src/domain/cribbageAchievements";
import { saveCribbageSession, cribbageSaveKey } from "../../src/persistence/cribbageSave";
import { expectProgressionResultLayout } from "../fixtures/progressionResultLayout";

test("Cribbage progression recovers a winning match once and keeps result actions reachable", async ({ page }) => {
  let session = advanceCribbageOpponent(createCribbageSession(42, "jack"));
  for (let i = 0; !cribbageComplete(session) && i < 250; i++) {
    const cards = cribbageSuggestion(session);
    session = advanceCribbageOpponent(transitionCribbageSession(session, session.review ? { type: "continue" }
      : session.game.phase === "crib" ? { type: "discard", cards: [cards[0], cards[1]] } : { type: "play", card: cards[0] }));
  }
  const result = cribbageMatchPerformance(session)!;
  expect(result.won).toBe(true);
  const save = saveCribbageSession({ ...session, matchId: "cribbage-progression-win" }, "2026-12-04");
  await page.addInitScript(({ key, save }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
  }, { key: cribbageSaveKey, save });
  await page.goto("/?preview=cribbage&tab=learn");
  await page.getByRole("tab", { name: "Play", exact: true }).click();
  const picker = page.getByRole("group", { name: "New match opponents" });
  await expect(page.getByRole("region", { name: "Challenges" }).getByRole("listitem")).toHaveCount(6);
  await picker.getByText("Black Lady", { exact: true }).click();
  await page.getByRole("button", { name: "Continue Cribbage", exact: true }).click();
  await expect(page.getByRole("region", { name: "Match achievements" })).toContainText(`${result.stars} / 3 stars`);
  await expect(page.getByRole("region", { name: "New milestone" })).toContainText("First victory");
  await expectProgressionResultLayout(page);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await picker.getByText("Jack of Clubs", { exact: true }).click();
  const records = page.getByRole("region", { name: "Personal records" });
  await expect(records).toContainText("Matches completed");
  const prior = await records.textContent();
  await page.getByRole("button", { name: "Continue Cribbage", exact: true }).click();
  await expect(page.getByRole("region", { name: "New milestone" })).toHaveCount(0);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await expect(records).toHaveText(prior!);
});
