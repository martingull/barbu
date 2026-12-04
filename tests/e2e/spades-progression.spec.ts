import { expectProgressionResultLayout } from "../fixtures/progressionResultLayout";
import { expect, test, type Page } from "@playwright/test";
import { createSpadesSession, transitionSpadesSession, spadesSessionSettlement } from "../../src/domain/spadesSession";
import { spadesSaveKey, saveSpadesSession } from "../../src/persistence/spadesSave";
import { expectTrickReviewLayout } from "../fixtures/trickReviewLayout";
import { trickReviewDelay } from "../../src/presentation/trickPlayback";

const table = (page: Page) => page.getByLabel("Spades hand table", { exact: true });
const next = (page: Page) => page.getByRole("button", { name: "Next trick", exact: true });
const challenges = (page: Page) => page.getByRole("region", { name: "Challenges" });
const saved = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), spadesSaveKey);
async function openSpades(page: Page) {
  await page.getByRole("button", { name: "Open Spades", exact: true }).click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
}
async function play(page: Page) {
  await page.getByLabel("Your Spades hand", { exact: true }).locator("button.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
}
async function start(page: Page) {
  await page.getByRole("button", { name: "Play Spades", exact: true }).click();
}

for (const width of [320, 360, 820]) {
  test(`Spades progression and stable review at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : width === 360 ? 740 : 1180 });
    await page.goto("/");
    await openSpades(page);
    const picker = page.getByRole("group", { name: "New match opponents" });
    await picker.getByText("Jack of Clubs", { exact: true }).click();
    await expect(challenges(page).getByRole("listitem")).toHaveCount(6);
    await expect(challenges(page)).toContainText("Win a match against Barbu");
    await expect(challenges(page).getByRole("button")).toHaveCount(0);
    await page.screenshot({ path: info.outputPath("spades-play.png"), fullPage: true, scale: "css" });
    await start(page);
    await expect(page.getByLabel("Your Spades hand").locator(".hand-card")).toHaveCount(13);
    await expect(page.locator(".contract-status")).toContainText("Easy");
    await page.getByRole("button", { name: "Adjust bid", exact: true }).click();
    const bids = (await saved(page)).bids;
    await page.getByRole("button", { name: "Increase You bid", exact: true }).click();
    expect((await saved(page)).bids).toEqual({ ...bids, You: bids.You + 1 });
    await page.getByRole("button", { name: "Show cards", exact: true }).click();
    await page.getByRole("button", { name: "Start hand", exact: true }).click();
    const before = (await table(page).boundingBox())!;
    await play(page);
    await expect(next(page)).toBeInViewport({ ratio: 1 });
    await expect(table(page).locator(".table-card.winning")).toHaveCount(1);
    await expect(page.getByLabel("Your remaining Spades hand").locator(".hand-card")).toHaveCount(12);
    await page.waitForTimeout(450);
    await expectTrickReviewLayout(table(page));
    const reviewing = (await table(page).boundingBox())!;
    expect(reviewing.y).toBeCloseTo(before.y, 0);
    expect(reviewing.height).toBeCloseTo(before.height, 0);
    await page.screenshot({ path: info.outputPath("spades-trick.png"), scale: "css" });
    await next(page).click();
    expect((await table(page).boundingBox())!.height).toBeCloseTo(before.height, 0);
    const position = await saved(page);
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await picker.getByText("Black Lady", { exact: true }).click();
    expect(await saved(page)).toEqual(position);
    await page.getByRole("button", { name: "Continue Spades", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("Easy");
  });
}

test("Spades terminal result awards stars and persistent challenges", async ({ page }, info) => {
  let session = transitionSpadesSession(createSpadesSession(8, undefined, "jack"), { type: "start-play" });
  for (let i = 0; i < 12; i++) {
    session = transitionSpadesSession(session, { type: "play-card", cardId: session.fullHand.legalCardIds[0] });
    session = transitionSpadesSession(session, { type: "next-trick" });
  }
  const complete = transitionSpadesSession(session, { type: "play-card", cardId: session.fullHand.legalCardIds[0] });
  const { result } = spadesSessionSettlement(complete);
  session = { ...session, matchId: "spades-test", scores: {
    playerSide: 500 - result!.playerSideScore, opponentSide: 350 - result!.opponentSideScore
  } };
  await page.addInitScript(({ key, value }) => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.setItem(key, JSON.stringify(value));
      sessionStorage.setItem("seeded", "yes");
    }
  }, { key: spadesSaveKey, value: saveSpadesSession(session, "now") });
  await page.goto("/");
  await openSpades(page);
  await page.getByRole("button", { name: "Continue Spades", exact: true }).click();
  await play(page);
  await expect(page.getByRole("region", { name: "Match achievements" })).toContainText("3 / 3 stars");
  await expect(page.getByRole("region", { name: "New milestone" })).toContainText("First victory");
  await expectProgressionResultLayout(page);
  await page.screenshot({ path: info.outputPath("spades-result.png"), fullPage: true, scale: "css" });
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("group", { name: "New match opponents" }).getByText("Jack of Clubs", { exact: true }).click();
  await expect(page.getByRole("region", { name: "Personal records" })).toContainText("Matches completed");
  await expect(challenges(page)).toContainText(/2\/6|3\/6/);
  await page.reload();
  await openSpades(page);
  await expect(challenges(page)).toContainText(/2\/6|3\/6/);
  await expect(page.getByRole("button", { name: "Continue Spades", exact: true })).toHaveCount(0);
});

test("Spades pacing is configured centrally and guided hands stay manual", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("switch", { name: "Automatically advance Spades tricks" }).click();
  await expect(page.getByRole("switch", { name: "Automatically advance Whist tricks" })).toHaveAttribute("aria-checked", "false");
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await openSpades(page);
  await start(page);
  await page.getByRole("button", { name: "Start hand", exact: true }).click();
  await page.clock.install();
  await play(page);
  await expect(next(page)).toBeVisible();
  await page.clock.runFor(trickReviewDelay + 100);
  await expect(page.getByRole("button", { name: "Play card", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("tab", { name: "Guided", exact: true }).click();
  await page.getByRole("button", { name: "Start guided hand", exact: true }).click();
  await page.getByRole("button", { name: "Start hand", exact: true }).click();
  await play(page);
  await page.clock.runFor(trickReviewDelay + 100);
  await expect(next(page)).toBeVisible();
});
