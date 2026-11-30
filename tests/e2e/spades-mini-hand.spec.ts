import { expect, test } from "@playwright/test";
import { createSpadesSession } from "../../src/domain/spadesSession";
import { spadesDef, spadesPartnerMiniHand } from "../../src/games/spades";
import { saveSpadesSession, spadesSaveKey } from "../../src/persistence/spadesSave";
import { learningEvidenceKey } from "../../src/persistence/learningEvidence";

test("Spades mini-hand changes the next lead without changing saved matches or review evidence", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const saved = JSON.stringify(saveSpadesSession(createSpadesSession(8), "now"));
  const prior = Object.fromEntries(spadesDef.learnSteps.filter(step => step.kind !== "mini-hand").map(step => [step.id, true]));
  await page.addInitScript(({ saveKey, saved, prior }) => {
    if (!localStorage.getItem(saveKey)) localStorage.setItem(saveKey, saved);
    if (!localStorage.getItem("barbu.courseProgress.v1")) localStorage.setItem("barbu.courseProgress.v1", JSON.stringify(prior));
  }, { saveKey: spadesSaveKey, saved, prior });
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Open Spades", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  const step = page.locator('[data-skill="spades-save-trump"]');
  await expect(step.getByText("Mini-hand", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Spades course progress")).toContainText("9 / 10 complete");
  await expect(page.getByLabel("Continue learning")).toContainText(spadesPartnerMiniHand.title);
  await page.getByRole("button", { name: "Continue lesson", exact: true }).click();
  const hand = page.getByLabel("Your mini-hand", { exact: true });
  const table = page.getByLabel("Spades mini-hand table", { exact: true });
  const guide = page.getByRole("region", { name: "Turn guidance" });
  const play = page.getByRole("button", { name: "Play card", exact: true });
  const board = (await table.boundingBox())!;
  for (const [first, second, keepsTrump] of [["2 C", "5 S", true], ["5 S", "2 C", false]] as const) {
    await expect(guide).toContainText("Barbu is your partner");
    await expect(hand.getByRole("button")).toHaveCount(13);
    await hand.getByRole("button", { name: first, exact: true }).click();
    await expect(play).toBeInViewport({ ratio: 1 });
    await play.click();
    await expect(guide).toContainText(keepsTrump ? "Barbu leads next" : "You lead next");
    await expect(table.getByRole("group", { name: "Winning card", exact: true })).toHaveCount(1);
    await page.getByRole("button", { name: "Next trick", exact: true }).click();
    await expect(table.getByRole("img", { name: "3♠", exact: true })).toHaveCount(keepsTrump ? 1 : 0);
    await expect(hand.getByRole("button", { name: "5 S", exact: true })).toHaveCount(keepsTrump ? 1 : 0);
    await expect(guide).toContainText(keepsTrump ? "Choose a card." : "You're on lead.");
    await hand.getByRole("button", { name: second, exact: true }).click();
    await play.click();
    await expect(guide).toContainText(keepsTrump ? "a second book" : "stays at one book");
    expect((await table.boundingBox())?.height).toBeCloseTo(board.height, 0);
    const finish = page.getByRole("button", { name: "Finish mini-hand", exact: true });
    await expect(finish).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath(`spades-mini-hand-${keepsTrump ? "saved" : "spent"}.png`), scale: "css" });
    await finish.click();
    await expect(page.getByRole("status")).toHaveText("Spades learning path complete.");
    if (keepsTrump) await page.getByRole("button", { name: "Try again", exact: true }).click();
  }
  await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  await expect(page.getByLabel("Spades course progress")).toContainText("10 / 10 complete");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1")!))).toEqual({ ...prior, [spadesPartnerMiniHand.id]: true });
  expect(await page.evaluate(key => localStorage.getItem(key), spadesSaveKey)).toBe(saved);
  expect(await page.evaluate(key => localStorage.getItem(key), learningEvidenceKey)).toBeNull();
  expect(errors).toEqual([]);
});
