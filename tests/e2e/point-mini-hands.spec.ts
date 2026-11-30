import { expect, test } from "@playwright/test";

test("Canasta requires the pair and staged opening before awarding credit", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/?preview=canasta");
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await btn("Open Canasta").click(); await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await page.locator('[data-skill="canasta-open-pile"] .lesson-topic').click();
  await btn("K♦, pack 2").click(); await btn("Black joker, pack 1").click(); await btn("Build opening").click();
  await expect(page.locator(".coach-feedback")).toContainText("two natural");
  await btn("Black joker, pack 1").click(); await btn("K♣, pack 2").click(); await btn("Build opening").click();
  const editorCard = (name: string) => page.getByRole("dialog").getByRole("button", { name, exact: true });
  for (const name of ["4♦, pack 2", "4♥, pack 2", "4♣, pack 2"]) await editorCard(name).click();
  await btn("Stage 3 cards").click();
  await expect(page.getByRole("dialog")).toContainText("110 points still needed.");
  await expect(btn("Confirm pickup")).toBeDisabled();
  for (const name of ["A♠, pack 2", "A♥, pack 1", "A♣, pack 2", "Black joker, pack 1"]) await editorCard(name).click();
  await btn("Stage 4 cards").click(); await btn("Confirm pickup").click();
  await expect(page.locator(".coach-feedback")).toContainText("buried cards");
  await expect(btn("Finish mini-hand")).toBeInViewport({ ratio: 1 });
  await btn("Finish mini-hand").click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1")!)["canasta-open-pile"])).toBe(true);
});

test("Cribbage reviews each play, retries a missed goal and separates count from score", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/?preview=cribbage&tab=learn");
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await page.locator('[data-skill="cribbage-peg-fifteen"] .lesson-topic').click();
  const play = async (card: string) => { await btn(card).click(); await btn("Play card").click(); };
  await play("3 H"); await btn("Retry mini-hand").click();
  await play("5 S"); await expect(page.locator(".coach-feedback")).toContainText("10 + 5 = 15. 2 pegging points");
  await btn("Next play").click();
  await play("K D"); await expect(page.locator(".coach-feedback")).toContainText("above 31");
  await play("7 D"); await expect(page.locator(".coach-feedback")).toContainText("24 + 7 = 31. 2 pegging points");
  await expect(btn("Finish mini-hand")).toBeInViewport({ ratio: 1 }); await btn("Finish mini-hand").click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1")!)["cribbage-peg-fifteen"])).toBe(true);
});
