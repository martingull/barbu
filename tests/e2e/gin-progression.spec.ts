import { expectProgressionResultLayout } from "../fixtures/progressionResultLayout";
import { expect, test, type Page } from "@playwright/test";
import { createGinSession, ginComplete, transitionGinSession, type GinSession } from "../../src/domain/ginRummySession";
import { chooseGinAction, ginObservation } from "../../src/domain/ginRummyPolicy";
import { defaultGinSettings } from "../../src/domain/ginRummyRules";
import { ginSaveKey, restoreGinSession, saveGinSession } from "../../src/persistence/ginRummySave";
import { normalizeOpponentProfile } from "../../src/domain/opponentProfiles";
import { ginMatchPerformance } from "../../src/domain/ginAchievements";

const save = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), ginSaveKey);
const challenges = (page: Page) => page.getByRole("region", { name: "Challenges" });
const picker = (page: Page) => page.getByRole("group", { name: "New match opponents" });
const actions = (page: Page) => page.getByLabel("Gin turn actions");

async function open(page: Page) {
  await page.getByRole("button", { name: "Open Gin Rummy", exact: true }).click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
}

for (const width of [320, 360, 820]) {
  test(`Gin progression and table fit at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : width === 360 ? 740 : 1180 });
    await page.addInitScript(() => localStorage.setItem("barbu.practiceSeed.v1", "1"));
    await page.goto("/"); await open(page);
    await picker(page).getByText("Jack of Clubs", { exact: true }).click();
    await expect(challenges(page).getByRole("listitem")).toHaveCount(6);
    await expect(challenges(page)).toContainText("Go gin against Black Lady");
    await expect(challenges(page)).toContainText("Win a game against Barbu");
    await expect(challenges(page).getByRole("button")).toHaveCount(0);
    await page.screenshot({ path: info.outputPath(`gin-progression-${width}.png`), scale: "css", fullPage: true });
    await page.getByRole("button", { name: "Play Gin Rummy", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("Easy");
    await expect(page.locator(".gin-table .opponent")).toContainText("Jack");
    const board = page.locator(".gin-table");
    const bounds = (await board.boundingBox())!;
    await actions(page).getByRole("button", { name: "Take upcard", exact: true }).click();
    await page.getByLabel("Your Gin Rummy hand").locator("button.legal").first().click();
    await expect(actions(page)).toBeInViewport({ ratio: 1 });
    expect((await board.boundingBox())!.height).toBeCloseTo(bounds.height, 0);
    const before = await save(page);
    await page.screenshot({ path: info.outputPath(`gin-easy-hand-${width}.png`), scale: "css" });
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await picker(page).getByText("Black Lady", { exact: true }).click();
    await page.getByRole("button", { name: "American 25/25", exact: true }).click();
    expect(await save(page)).toEqual(before);
    await page.getByRole("button", { name: "Continue Gin Rummy", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("Easy");
    await expect(page.locator(".table-play-topbar")).toContainText("Classic 20/10");
    await expect(page.locator(".gin-table .opponent")).toContainText("Jack");
  });
}

function winningGame() {
  for (let seed = 1; seed <= 10; seed++) {
    let session = createGinSession(seed, defaultGinSettings, "jack"), i = 0;
    while (!ginComplete(session) && i++ < 2000) {
      session = transitionGinSession(session, session.hand.phase === "complete" ? { type: "next", seed: seed + i }
        : chooseGinAction(ginObservation(session), session.hand.turn === 0 ? "barbu" : normalizeOpponentProfile(session.opponentProfile)));
    }
    if (ginMatchPerformance(session)?.won) return session;
  }
  throw Error("Expected a deterministic winning Gin game");
}

test("Gin achievements, game records and challenges survive reload and are scoped by scoring", async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const session: GinSession = winningGame();
  const performance = ginMatchPerformance(session)!;
  await page.goto("/");
  await page.evaluate(({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)), { key: ginSaveKey, saved: saveGinSession(session, "legacy") });
  await page.reload();
  await page.getByRole("button", { name: "Continue Gin Rummy", exact: true }).click();
  const result = page.getByRole("region", { name: "Match achievements" });
  await expect(result).toContainText(`${performance.stars} / 3 stars`);
  await expect(result).toContainText(`${performance.scores[0]} - ${performance.scores[1]}`);
  await expect(page.getByRole("region", { name: "New milestone" })).toContainText("First victory");
  await expectProgressionResultLayout(page);
  await expect(page.getByRole("button", { name: "Replay hand", exact: true })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("gin-match-achievements.png"), scale: "css", fullPage: true });
  const completed = await save(page);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await picker(page).getByText("Jack of Clubs", { exact: true }).click();
  await expect(challenges(page).locator("li[data-complete=true]").filter({ hasText: "Win a game against Jack" })).toHaveCount(1);
  await expect(page.getByRole("region", { name: "Personal records" })).toContainText("Games completed");
  await page.getByRole("button", { name: "American 25/25", exact: true }).click();
  await expect(challenges(page)).toContainText("0/6");
  await expect(page.getByRole("region", { name: "Personal records" })).toContainText("No completed matches yet");
  await page.reload();
  await page.getByRole("button", { name: "Continue Gin Rummy", exact: true }).click();
  await expect(result).toBeVisible();
  await expect(page.getByRole("region", { name: "New milestone" })).toHaveCount(0);
  expect(restoreGinSession(await save(page))).toEqual(restoreGinSession(completed));
});

test("Gin shares the device haptics setting; upcard animation respects reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const pulses: number[] = [];
    Object.defineProperty(navigator, "vibrate", { value: (pattern: number) => { pulses.push(pattern); return true; } });
    Object.defineProperty(window, "ginPulses", { value: pulses });
    localStorage.setItem("barbu.practiceSeed.v1", "1");
  });
  const pulses = () => page.evaluate(() => (window as unknown as { ginPulses: number[] }).ginPulses);
  await page.goto("/"); await open(page);
  await page.getByRole("button", { name: "Play Gin Rummy", exact: true }).click();
  await expect(page.locator(".upcard-face")).toHaveCSS("animation-name", "none");
  await actions(page).getByRole("button", { name: "Take upcard", exact: true }).click();
  await page.getByLabel("Your Gin Rummy hand").locator("button.legal").first().click();
  expect(await pulses()).toEqual([15, 8]);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("switch", { name: "Haptic feedback" }).click();
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await open(page); await page.getByRole("button", { name: "Continue Gin Rummy", exact: true }).click();
  await page.getByLabel("Your Gin Rummy hand").locator("button.legal").first().click();
  await actions(page).getByRole("button", { name: "Discard", exact: true }).click();
  expect(await pulses()).toEqual([15, 8]);
});
