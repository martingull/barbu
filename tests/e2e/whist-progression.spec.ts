import { expectProgressionResultLayout } from "../fixtures/progressionResultLayout";
import { expect, test, type Page } from "@playwright/test";
import { createWhistSession, transitionWhistSession, type WhistSession } from "../../src/domain/whistSession";
import { whistSaveKey, saveWhistSession } from "../../src/persistence/whistSave";
import { trickReviewDelay } from "../../src/presentation/trickPlayback";
import { expectTrickReviewLayout } from "../fixtures/trickReviewLayout";

const table = (page: Page) => page.getByLabel("Whist hand table", { exact: true });
const next = (page: Page) => page.getByRole("button", { name: "Next trick", exact: true });
const challenges = (page: Page) => page.getByRole("region", { name: "Challenges" });
const saved = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), whistSaveKey);

async function openWhist(page: Page) {
  await page.getByRole("button", { name: "Open Whist", exact: true }).click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
}

async function play(page: Page) {
  await page.getByLabel("Your Whist hand", { exact: true }).locator("button.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
}

for (const width of [320, 360, 820]) {
  test(`Whist difficulty, checklist and stable trick review at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : width === 360 ? 740 : 1180 });
    await page.goto("/");
    await openWhist(page);
    const picker = page.getByRole("group", { name: "New match opponents" });
    await picker.getByText("Jack of Clubs", { exact: true }).click();
    await expect(picker.getByRole("radio", { name: "Jack of Clubs, Easy" })).toBeChecked();
    await expect(challenges(page).getByRole("listitem")).toHaveCount(6);
    await expect(challenges(page)).toContainText("Finish a game against Jack");
    await expect(challenges(page)).toContainText("Win a game against Barbu");
    await expect(challenges(page).getByRole("button")).toHaveCount(0);
    await page.screenshot({ path: info.outputPath(`whist-play-${width}.png`), fullPage: true, scale: "css" });
    await page.getByRole("button", { name: "Play Whist", exact: true }).click();
    await expect(page.getByLabel("Whist match score")).toContainText("Easy");
    await expect(page.locator(".contract-status")).toContainText("Easy");
    const before = (await table(page).boundingBox())!;
    await play(page);
    await expect(next(page)).toBeInViewport({ ratio: 1 });
    await expect(table(page).locator(".table-card.winning")).toHaveCount(1);
    await expect(page.getByLabel("Your remaining Whist hand").locator(".hand-card")).toHaveCount(12);
    await page.waitForTimeout(450);
    await expectTrickReviewLayout(table(page));
    const reviewing = (await table(page).boundingBox())!;
    expect(reviewing.y).toBeCloseTo(before.y, 0);
    expect(reviewing.height).toBeCloseTo(before.height, 0);
    await page.screenshot({ path: info.outputPath(`whist-trick-${width}.png`), scale: "css" });
    await next(page).click();
    const after = (await table(page).boundingBox())!;
    expect(after.height).toBeCloseTo(before.height, 0);
    const position = await saved(page);
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await picker.getByText("Black Lady", { exact: true }).click();
    expect(await saved(page)).toEqual(position);
    await expect(page.getByText(/Jack of Clubs \(Easy\)/)).toBeVisible();
    await page.getByRole("button", { name: "Continue Whist", exact: true }).click();
    await expect(page.getByLabel("Whist match score")).toContainText("Easy");
  });
}

function nearWin(mode: "game" | "rubber") {
  for (let seed = 1; seed < 100; seed++) {
    let session = createWhistSession(seed, mode, "jack");
    for (let i = 0; i < 12; i++) {
      session = transitionWhistSession(session, { type: "play-card", cardId: session.fullHand.legalCardIds[0] });
      session = transitionWhistSession(session, { type: "next-trick" });
    }
    const complete = transitionWhistSession(session, { type: "play-card", cardId: session.fullHand.legalCardIds[0] });
    const tricks = complete.fullHand.completedTricks.filter(trick => trick.winnerIndex % 2 === 0).length;
    if (tricks >= 7) return { ...session, matchId: `test-${mode}`, scores: { playerSide: 4, opponentSide: 0 } };
  }
  throw Error("Expected a winning deal");
}

async function inject(page: Page, session: WhistSession) {
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), { key: whistSaveKey, value: saveWhistSession(session, "now") });
  await page.goto("/");
  await openWhist(page);
  await page.getByRole("button", { name: "Continue Whist", exact: true }).click();
}

test("Whist game achievements and milestones persist without affecting rubber progress", async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await inject(page, nearWin("game"));
  await play(page);
  await expect(page.getByRole("region", { name: "Match achievements" })).toContainText("3 / 3 stars");
  await expect(page.getByRole("region", { name: "New milestone" })).toContainText("First victory");
  await expect(page.getByRole("region", { name: "New milestone" })).toContainText("3 challenges completed");
  await expectProgressionResultLayout(page);
  await page.screenshot({ path: info.outputPath("whist-result.png"), fullPage: true, scale: "css" });
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await expect(challenges(page)).toContainText("3/6");
  await page.getByRole("group", { name: "New match opponents" }).getByText("Jack of Clubs", { exact: true }).click();
  await expect(page.getByRole("region", { name: "Personal records" })).toContainText("Games completed");
  await page.getByRole("radio", { name: /Rubber/ }).click();
  await expect(challenges(page)).toContainText("0/6");
  await expect(challenges(page)).toContainText("Win a rubber against Barbu");
  await expect(page.getByRole("region", { name: "Personal records" })).toContainText("No completed matches yet");
  await page.reload();
  await openWhist(page);
  await expect(challenges(page)).toContainText("3/6");
});

test("rubber records do not count the intermediate game win", async ({ page }) => {
  await inject(page, nearWin("rubber"));
  await play(page);
  await expect(page.getByRole("region", { name: "Match achievements" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Hand achievements" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next game", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await expect(challenges(page)).toContainText("0/6");
});

test("central Whist pacing is independent of Hearts and leaves guided hands manual", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const whist = page.getByRole("switch", { name: "Automatically advance Whist tricks" });
  await whist.click();
  await expect(whist).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("switch", { name: "Automatically continue tricks" })).toHaveAttribute("aria-checked", "false");
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await openWhist(page);
  await page.getByRole("button", { name: "Play Whist", exact: true }).click();
  await page.clock.install();
  await play(page);
  await expect(next(page)).toBeVisible();
  await page.clock.runFor(trickReviewDelay + 100);
  await expect(page.getByRole("button", { name: "Play card", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("tab", { name: "Guided", exact: true }).click();
  await page.getByRole("button", { name: "Start guided hand", exact: true }).click();
  await play(page);
  await page.clock.runFor(trickReviewDelay + 100);
  await expect(next(page)).toBeVisible();
});

test("Whist independent and guided play use the same device haptic switch", async ({ page }) => {
  await page.addInitScript(() => {
    const pulses: number[] = [];
    Object.defineProperty(navigator, "vibrate", { value: (pattern: number) => { pulses.push(pattern); return true; } });
    Object.defineProperty(window, "whistPulses", { value: pulses });
  });
  const pulses = () => page.evaluate(() => (window as unknown as { whistPulses: number[] }).whistPulses);
  await page.goto("/");
  await openWhist(page);
  await page.getByRole("button", { name: "Play Whist", exact: true }).click();
  await play(page);
  expect(await pulses()).toEqual([8, 15]);
  await next(page).click();
  expect(await pulses()).toEqual([8, 15]);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("switch", { name: "Haptic feedback" }).click();
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await openWhist(page);
  await page.getByRole("tab", { name: "Guided", exact: true }).click();
  await page.getByRole("button", { name: "Start guided hand", exact: true }).click();
  await play(page);
  expect(await pulses()).toEqual([8, 15]);
});
