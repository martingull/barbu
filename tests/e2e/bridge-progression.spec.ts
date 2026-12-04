import { expectProgressionResultLayout } from "../fixtures/progressionResultLayout";
import { expect, test, type Page } from "@playwright/test";
import { createBridgeSession, transitionBridgeSession, type BridgeSession } from "../../src/domain/bridgeSession";
import { bridgeBoardPerformance } from "../../src/domain/bridgeAchievements";
import { bridgeActiveHand } from "../../src/features/bridge/bridgePresentation";
import { trickTakingSeats as seats } from "../../src/domain/trickTakingScore";
import { bridgeSaveKey, saveBridgeSession } from "../../src/persistence/bridgeSave";
import { expectTrickReviewLayout } from "../fixtures/trickReviewLayout";
import { trickReviewDelay } from "../../src/presentation/trickPlayback";

const table = (page: Page) => page.getByLabel("Current trick", { exact: true });
const next = (page: Page) => page.getByRole("button", { name: "Next trick", exact: true });
const challenges = (page: Page) => page.getByRole("region", { name: "Challenges" });
const picker = (page: Page) => page.getByRole("group", { name: "New board opponents" });
const saved = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), bridgeSaveKey);
async function openBridge(page: Page) {
  await page.getByRole("button", { name: "Open Bridge", exact: true }).click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
}
async function play(page: Page) {
  await page.locator(".bridge-thumb-hand button.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
}
function deal(seed: number, declarer = 2) {
  const session = createBridgeSession(seed, declarer + 1, "standard-american", "jack");
  return { ...transitionBridgeSession({ ...session, auctionCalls: ["1NT", "Pass", "Pass", "Pass"].map((call, i) =>
    ({ seat: seats[(declarer + i) % 4], call })) }, { type: "start-play" }), matchId: `board-${seed}` };
}
async function inject(page: Page, session: BridgeSession) {
  await page.addInitScript(({ key, value }) => {
    if (!sessionStorage.getItem("bridge-seeded")) {
      localStorage.setItem(key, JSON.stringify(value));
      sessionStorage.setItem("bridge-seeded", "yes");
    }
  }, { key: bridgeSaveKey, value: saveBridgeSession(session, "now") });
  await page.goto("/");
  await openBridge(page);
}
for (const width of [320, 360, 820]) {
  test(`Bridge progression, dummy controls and stable review at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : width === 360 ? 740 : 1180 });
    await inject(page, deal(12));
    await picker(page).getByText("Black Lady", { exact: true }).click();
    await expect(challenges(page).getByRole("listitem")).toHaveCount(6);
    await expect(challenges(page)).toContainText("Make or defeat a contract against Barbu");
    await page.screenshot({ path: info.outputPath("bridge-play.png"), fullPage: true, scale: "css" });
    await page.getByRole("button", { name: "Continue Bridge", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("Easy");
    await page.waitForTimeout(100);
    const before = (await table(page).boundingBox())!;
    for (let i = 0; i < 2 && !await next(page).isVisible(); i++) await play(page);
    await expect(next(page)).toBeInViewport({ ratio: 1 });
    await expect(table(page).locator(".table-card.winning")).toHaveCount(1);
    await expect(page.getByLabel("Remaining Bridge hand").locator(".hand-card")).toHaveCount(12);
    await expect(page.getByLabel("Remaining Bridge hand").locator("button")).toHaveCount(0);
    await page.waitForTimeout(450);
    await expectTrickReviewLayout(table(page));
    const review = (await table(page).boundingBox())!;
    expect(review.y).toBeCloseTo(before.y, 0);
    expect(review.height).toBeCloseTo(before.height, 0);
    await page.screenshot({ path: info.outputPath("bridge-trick.png"), scale: "css" });
    await next(page).click();
    expect((await table(page).boundingBox())!.height).toBeCloseTo(before.height, 0);
    expect((await saved(page)).fullHand.opponentProfile).toBe("jack");
  });
}

function beforeSuccessfulBoard() {
  for (let seed = 1; seed < 100; seed++) {
    let session: BridgeSession = deal(seed, 1);
    while (session.fullHand.status !== "complete") {
      if (session.fullHandReviewTrickCount) session = transitionBridgeSession(session, { type: "next-trick" });
      const before = session;
      session = transitionBridgeSession(session, { type: "play-card", cardId: bridgeActiveHand(session.fullHand).legalCardIds[0] });
      if (session.fullHand.status === "complete" && bridgeBoardPerformance(session)?.success) return before;
    }
  }
  throw Error("Expected successful defense");
}
test("Bridge records a successful board once, with system-specific progress", async ({ page }, info) => {
  await inject(page, beforeSuccessfulBoard());
  await page.getByRole("button", { name: "Continue Bridge", exact: true }).click();
  await play(page);
  await expect(page.getByRole("region", { name: "Board achievements" })).toBeVisible();
  await expect(page.getByRole("region", { name: "New milestone" })).toContainText("First successful board");
  await expectProgressionResultLayout(page, "Board achievements");
  await page.screenshot({ path: info.outputPath("bridge-result.png"), fullPage: true, scale: "css" });
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await picker(page).getByText("Jack of Clubs", { exact: true }).click();
  await expect(page.getByRole("region", { name: "Personal records" })).toContainText("Boards played");
  await expect(challenges(page)).toContainText("1/6");
  await page.getByRole("button", { name: "Acol Foundation", exact: true }).click();
  await expect(challenges(page)).toContainText("0/6");
  await expect(page.getByRole("region", { name: "Personal records" })).toContainText("No completed boards yet");
  await page.getByRole("button", { name: "Standard American Foundation", exact: true }).click();
  await expect(challenges(page)).toContainText("1/6");
  await page.getByRole("button", { name: "Continue Bridge", exact: true }).click();
  await expect(page.getByRole("region", { name: "New milestone" })).toHaveCount(0);
  await page.getByRole("button", { name: "Next board", exact: true }).click();
  expect((await saved(page)).fullHand.opponentProfile).toBe("jack");
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await expect(challenges(page)).toContainText("1/6");
});

test("Bridge pace uses central Settings", async ({ page }) => {
  await inject(page, deal(12));
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("switch", { name: "Automatically advance Bridge tricks" }).click();
  await expect(page.getByRole("switch", { name: "Automatically advance Spades tricks" })).toHaveAttribute("aria-checked", "false");
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await openBridge(page);
  await page.getByRole("button", { name: "Continue Bridge", exact: true }).click();
  await page.clock.install();
  for (let i = 0; i < 2 && !await next(page).isVisible(); i++) await play(page);
  await expect(next(page)).toBeVisible();
  await page.clock.runFor(trickReviewDelay + 100);
  await expect(page.getByRole("button", { name: "Play card", exact: true })).toBeVisible();
});
