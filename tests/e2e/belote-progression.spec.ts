import { expectProgressionResultLayout } from "../fixtures/progressionResultLayout";
import { expect, test, type Page } from "@playwright/test";
import { createBeloteSession, beloteComplete, belotePosition, transitionBeloteSession, type BeloteSession } from "../../src/domain/beloteSession";
import { advanceBeloteOpponents, chooseBeloteAction } from "../../src/domain/belotePolicy";
import { beloteMatchPerformance } from "../../src/domain/beloteAchievements";
import { saveBeloteSession, beloteSaveKey } from "../../src/persistence/beloteSave";
import { expectTrickReviewLayout } from "../fixtures/trickReviewLayout";
import { trickReviewDelay } from "../../src/presentation/trickPlayback";

const picker = (page: Page) => page.getByRole("group", { name: "New match opponents" });
const challenges = (page: Page) => page.getByRole("region", { name: "Challenges" });
const table = (page: Page) => page.getByLabel("Belote card table", { exact: true });
const next = (page: Page) => page.getByRole("button", { name: "Next trick", exact: true });
const saved = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), beloteSaveKey);
async function openPlay(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Open Belote", exact: true }).click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
}
async function seed(page: Page) {
  await page.addInitScript(() => { if (!localStorage.getItem("barbu.practiceSeed.v1")) localStorage.setItem("barbu.practiceSeed.v1", "3"); });
}
async function play(page: Page) {
  await page.getByLabel("Your Belote hand", { exact: true }).locator("button.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
}
for (const width of [320, 360, 820]) {
  test(`Belote progression and stable trick review at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : width === 360 ? 740 : 1180 });
    await seed(page);
    await openPlay(page);
    await picker(page).getByText("Jack of Clubs", { exact: true }).click();
    await expect(challenges(page).getByRole("listitem")).toHaveCount(6);
    await expect(challenges(page)).toContainText("Make a capot");
    await expect(challenges(page)).toContainText("Win a game against Barbu");
    await expect(challenges(page).getByRole("button")).toHaveCount(0);
    await page.screenshot({ path: info.outputPath("belote-play.png"), fullPage: true, scale: "css" });
    await page.getByRole("button", { name: "Play Belote", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("Easy");
    await page.getByRole("button", { name: /^Take / }).first().click();
    await expect(page.getByLabel("Your Belote hand").locator(".hand-card")).toHaveCount(8);
    await expect(table(page).locator(".tutor-slot .cardholder-label span")).toHaveText("North");
    await expect(table(page).locator(".right-slot .cardholder-label span")).toHaveText("East");
    await expect(table(page).locator(".you-slot .cardholder-label span")).toHaveText("South");
    await expect(table(page).locator(".left-slot .cardholder-label span")).toHaveText("West");
    await expect(page.getByLabel("Belote score").getByLabel("North + South")).toHaveText("NS");
    await expect(page.getByLabel("Belote score").getByLabel("East + West")).toHaveText("EW");
    const before = (await table(page).boundingBox())!;
    await play(page);
    await expect(next(page)).toBeInViewport({ ratio: 1 });
    await expect(table(page).locator(".table-card.winning")).toHaveCount(1);
    await expect(page.getByLabel("Your Belote hand").locator(".hand-card")).toHaveCount(7);
    await expect(page.getByLabel("Your Belote hand").locator("button")).toHaveCount(0);
    await page.waitForTimeout(450);
    await expectTrickReviewLayout(table(page));
    const reviewing = (await table(page).boundingBox())!;
    expect(reviewing.height).toBeCloseTo(before.height, 0);
    expect(reviewing.y).toBeCloseTo(before.y, 0);
    await page.screenshot({ path: info.outputPath("belote-trick.png"), scale: "css" });
    await next(page).click();
    const position = await saved(page);
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await picker(page).getByText("Black Lady", { exact: true }).click();
    expect(await saved(page)).toEqual(position);
    await page.getByRole("button", { name: "Continue Belote", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("Easy");
  });
}

function nearWin() {
  for (let seed = 1; seed < 30; seed++) {
    let session = advanceBeloteOpponents(createBeloteSession(seed, undefined, "jack"));
    for (let n = 0; n < 1000 && !beloteComplete(session); n++) {
      const hand = session.hand, before = session;
      const action = hand.phase === "complete" || hand.phase === "passed_out" ? { type: "next-hand" as const, seed: seed + session.handNumber }
        : hand.phase === "review" ? { type: "next-trick" as const } : chooseBeloteAction(belotePosition(hand, 2));
      session = advanceBeloteOpponents(transitionBeloteSession(session, action));
      if (beloteMatchPerformance(session)?.won && action.type === "play-card") return { before, action, session };
    }
  }
  throw Error("Expected a winning Belote game");
}
async function inject(page: Page, session: BeloteSession) {
  await page.addInitScript(({ key, value }) => {
    if (!sessionStorage.getItem("belote-seeded")) {
      localStorage.setItem(key, JSON.stringify(value));
      sessionStorage.setItem("belote-seeded", "yes");
    }
  }, { key: beloteSaveKey, value: saveBeloteSession(session, "2026-12-03T12:00:00Z") });
  await openPlay(page);
}
test("Belote awards game achievements once, with a scrolling settlement and persisted records", async ({ page }, info) => {
  const { before, action, session } = nearWin();
  const performance = beloteMatchPerformance(session)!;
  await inject(page, { ...before, matchId: "belote-win-test" });
  await page.getByRole("button", { name: "Continue Belote", exact: true }).click();
  const id = action.cardId;
  await page.getByLabel("Your Belote hand").getByRole("button", { name: `${id.slice(0, -1)} ${id.at(-1)}`, exact: true }).click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  await expect(page.getByRole("region", { name: "Match achievements" })).toContainText(`${performance.stars} / 3 stars`);
  await expect(page.getByRole("region", { name: "New milestone" })).toContainText("First victory");
  await expectProgressionResultLayout(page);
  await expect(page.locator(".app-shell")).not.toHaveClass(/fixed-play-screen/);
  const score = page.getByLabel("Belote score calculation");
  const review = page.getByRole("button", { name: "Review your decisions", exact: true });
  const newGame = page.getByRole("button", { name: "New game", exact: true });
  expect((await score.boundingBox())!.y + (await score.boundingBox())!.height).toBeLessThanOrEqual((await review.boundingBox())!.y + 1);
  expect((await review.boundingBox())!.y + (await review.boundingBox())!.height).toBeLessThanOrEqual((await newGame.boundingBox())!.y + 1);
  await page.screenshot({ path: info.outputPath("belote-result.png"), fullPage: true, scale: "css" });
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await picker(page).getByText("Jack of Clubs", { exact: true }).click();
  const records = page.getByRole("region", { name: "Personal records" });
  await expect(records).toContainText("Games completed");
  const prior = await records.textContent();
  await page.getByRole("button", { name: "Continue Belote", exact: true }).click();
  await expect(page.getByRole("region", { name: "New milestone" })).toHaveCount(0);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await expect(records).toHaveText(prior!);
  await openPlay(page);
  await expect(records).toHaveText(prior!);
});

test("Belote pacing uses central Settings and guided hands remain manual", async ({ page }) => {
  await seed(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("switch", { name: "Automatically advance Belote tricks" }).click();
  await expect(page.getByRole("switch", { name: "Automatically advance Euchre tricks" })).toHaveAttribute("aria-checked", "false");
  await openPlay(page);
  await page.getByRole("button", { name: "Play Belote", exact: true }).click();
  await page.getByRole("button", { name: /^Take / }).first().click();
  await page.clock.install();
  await play(page);
  await expect(next(page)).toBeVisible();
  await page.clock.runFor(trickReviewDelay + 100);
  await expect(page.getByRole("button", { name: "Play card", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("tab", { name: "Guided", exact: true }).click();
  await page.getByRole("button", { name: "Start guided hand", exact: true }).click();
  if (await page.getByRole("button", { name: /^Take / }).first().isVisible()) await page.getByRole("button", { name: /^Take / }).first().click();
  await play(page);
  await page.clock.runFor(trickReviewDelay + 100);
  await expect(next(page)).toBeVisible();
});
