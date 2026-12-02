import { expect, test, type Page } from "@playwright/test";
import { startGuidedHand } from "../fixtures/startGuidedHand";
import { createBridgeSession, transitionBridgeSession } from "../../src/domain/bridgeSession";
import { bridgeAuctionStatus, bridgeFinalizeContract } from "../../src/domain/bridgeAuction";
import { bridgeCompletedReview } from "../../src/domain/bridgeDecisionReview";
import { bridgeLearningPosition } from "../../src/domain/bridgeLearning";
import { bridgeBoardRecommendation } from "../../src/features/bridge/bridgeGuidance";
import { bridgeDefinitionFor } from "../../src/games/bridge";
import { saveBridgeSession, bridgeSaveKey } from "../../src/persistence/bridgeSave";
import type { BridgeBiddingSystemId } from "../../src/domain/bridgeSystems";

function seedFor(system: BridgeBiddingSystemId, passed = false) {
  for (let seed = 1; seed < 300; seed++) {
    let session = createBridgeSession(seed, 1, system);
    for (let index = 0; index < 40 && !bridgeAuctionStatus(session.auctionCalls, 0).complete; index++) {
      session = transitionBridgeSession(session, { type: "make-call" });
    }
    const status = bridgeAuctionStatus(session.auctionCalls, 0);
    if (passed ? status.passedOut : !status.passedOut && bridgeFinalizeContract(session.auctionCalls, session.fullHand)?.declarer === "You") return seed;
  }
  throw Error(`No guided deal for ${system}`);
}

async function finishAuction(page: Page) {
  for (let index = 0; index < 40; index++) {
    const makeCall = page.getByRole("button", { name: "Make call", exact: true });
    if (!await makeCall.isVisible()) return;
    const useSuggestion = page.getByRole("button", { name: "Use suggestion", exact: true });
    if (await useSuggestion.isVisible()) {
      await expect(page.getByRole("button", { name: "Pass", exact: true })).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByText("Suggested call", { exact: true })).toHaveCount(0);
      await useSuggestion.click();
    }
    await makeCall.click();
  }
  throw Error("Auction did not finish");
}

for (const system of ["acol-foundation", "standard-american"] as const) {
  test(`guided Bridge ${system} connects auction, controlled hands and a recommended lesson`, async ({ page }, info) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 320, height: 568 });
    const saved = JSON.stringify(saveBridgeSession(createBridgeSession(8), "2026-11-28"));
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(({ system, seed, saved, key }) => {
      localStorage.setItem("barbu.bridgeBiddingSystem.v1", JSON.stringify(system));
      localStorage.setItem("barbu.practiceSeed.v1", String(seed));
      localStorage.setItem(key, saved);
    }, { system, seed: seedFor(system), saved, key: bridgeSaveKey });
    await page.goto("/");
    await page.getByRole("button", { name: "Open Bridge", exact: true }).click();
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    await page.getByRole("tab", { name: "Guided", exact: true }).click();
    await expect(page.getByRole("tabpanel", { name: "Guided", exact: true })).toContainText("set a contract");
    await startGuidedHand(page);
    const bidding = page.getByRole("region", { name: "Bridge bidding box", exact: true });
    const notes = bidding.locator("details").filter({ hasText: "Bidding notes" });
    const history = bidding.getByRole("region", { name: "Bridge auction history", exact: true });
    const bids = bidding.getByLabel("Bridge bids", { exact: true });
    await expect(bidding.getByLabel("Your Bridge auction hand").getByRole("img")).toHaveCount(13);
    await expect(page.getByRole("heading", { name: "Bridge auction", exact: true })).toBeInViewport({ ratio: 1 });
    await expect(bidding.getByText(/\d+ high-card points/, { exact: false }).first()).toBeVisible();
    await expect(bidding.getByRole("button", { name: "Make call", exact: true })).toBeEnabled();
    await expect(bidding.getByRole("button", { name: "Use suggestion", exact: true })).toBeEnabled();
    await expect(bidding.getByRole("button", { name: "Pass", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(bidding.getByText("Suggested call", { exact: true })).toHaveCount(0);
    await expect(bidding.locator("button.recommended")).toHaveCount(0);
    await expect(notes).not.toHaveAttribute("open");
    await expect(history).toBeInViewport({ ratio: 1 });
    await expect(history.getByRole("columnheader")).toHaveText(["North", "East", "South", "West"]);
    await expect(history.locator("tbody tr").first().getByRole("cell")).toHaveText(
      [...createBridgeSession(seedFor(system), 1, system).auctionCalls.map(call => call.call), "", ""]
    );
    expect((await history.boundingBox())!.y).toBeLessThan((await bids.boundingBox())!.y);
    await expect(bids.getByRole("button")).toHaveCount(20);
    await expect(bids.getByRole("button", { name: "4NT", exact: true })).toBeEnabled();
    await expect(bids.getByRole("button", { name: "5NT", exact: true })).toHaveCount(0);
    await page.screenshot({ path: info.outputPath("bridge-auction-compact.png"), fullPage: true, scale: "css" });
    await bidding.getByRole("button", { name: "More bids", exact: true }).click();
    await expect(bids.getByRole("button")).toHaveCount(35);
    await bids.getByRole("button", { name: "7NT", exact: true }).click();
    await bidding.getByRole("button", { name: "Fewer bids", exact: true }).click();
    await expect(bids.getByRole("button", { name: "7NT", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Pass", exact: true }).click();
    await expect(notes.getByText("Selected Pass:", { exact: false })).not.toBeVisible();
    await notes.locator("summary").click();
    await expect(notes.getByText("Selected Pass:", { exact: false })).toBeVisible();
    await expect(notes).not.toContainText("The teaching policy suggests");
    await expect(notes.getByText("high-card points (A=4, K=3, Q=2, J=1)", { exact: false })).toBeVisible();
    await page.screenshot({ path: info.outputPath("bridge-auction-coaching.png"), fullPage: true, scale: "css" });
    await notes.locator("summary").click();
    await page.getByRole("button", { name: "Use suggestion", exact: true }).click();
    await expect(bidding.getByText("Suggested call", { exact: true })).toBeVisible();
    await expect(bidding.locator("button.recommended")).toHaveAttribute("aria-pressed", "true");
    await finishAuction(page);
    await expect(bidding).toContainText("You are South declarer");
    await expect(history.locator("tbody td:nth-child(3)").first()).not.toHaveText("");
    await expect(bids).toHaveCount(0);
    await expect(bidding.getByRole("button", { name: "Use suggestion", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Start play", exact: true }).click();
    const guidance = page.getByRole("region", { name: "Turn guidance", exact: true });
    const board = page.locator(".play-board-region");
    await expect(page.locator(".bridge-thumb-hand .legal").first()).toBeVisible();
    await page.waitForTimeout(200);
    const baseline = (await board.boundingBox())!;
    let sawDummy = false;
    for (let index = 0; index < 45; index++) {
      if (await page.getByRole("heading", { name: "Guided board complete", exact: true }).isVisible()) break;
      const next = page.getByRole("button", { name: "Next trick", exact: true });
      if (await next.isVisible()) { await expect(guidance).toContainText("South"); await next.click(); }
      else {
        const dummy = page.getByLabel("North dummy hand", { exact: true });
        const isDummy = await dummy.isVisible();
        await page.locator(".bridge-thumb-hand .legal").first().click();
        if (isDummy) { sawDummy = true; await expect(guidance).toContainText("North dummy, not your South hand"); }
        const bounds = (await board.boundingBox())!;
        expect(Math.abs(bounds.y - baseline.y)).toBeLessThanOrEqual(1);
        expect(Math.abs(bounds.height - baseline.height)).toBeLessThanOrEqual(1);
        await expect(page.getByRole("button", { name: "Play card", exact: true })).toBeInViewport({ ratio: 1 });
        if (isDummy && index < 5) await page.screenshot({ path: info.outputPath("bridge-dummy-coaching.png"), scale: "css" });
        await page.getByRole("button", { name: "Play card", exact: true }).click();
      }
    }
    expect(sawDummy).toBe(true);
    await expect(page.getByRole("heading", { name: "Guided board complete", exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your auction in review", exact: true })).toContainText("HCP");
    await expect(page.getByRole("region", { name: "Your hand in review", exact: true })).toBeVisible();
    const recommendation = page.getByRole("region", { name: "Suggested next lesson", exact: true });
    const lesson = recommendation.getByRole("button");
    await lesson.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath("bridge-next-lesson.png"), scale: "css" });
    expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"))).toBeNull();
    expect(await page.evaluate(key => localStorage.getItem(key), bridgeSaveKey)).toBe(saved);
    await lesson.click();
    await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await expect(page.getByLabel("Bridge course progress")).toContainText(system === "acol-foundation" ? "0 / 18" : "0 / 19");
    expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBeNull();
    expect(await page.evaluate(key => localStorage.getItem(key), bridgeSaveKey)).toBe(saved);
    expect(errors).toEqual([]);
  });
}

test("a passed-out guided auction recommends a system-aware bidding lesson without crediting it", async ({ page }) => {
  await page.addInitScript(seed => {
    localStorage.setItem("barbu.bridgeBiddingSystem.v1", JSON.stringify("acol-foundation"));
    localStorage.setItem("barbu.practiceSeed.v1", String(seed));
  }, seedFor("acol-foundation", true));
  await page.goto("/");
  await page.getByRole("button", { name: "Open Bridge", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await startGuidedHand(page);
  await finishAuction(page);
  const recommendation = page.getByRole("region", { name: "Suggested next lesson", exact: true });
  await expect(recommendation).toContainText("legitimate result");
  await recommendation.getByRole("button", { name: "Practise Opening bids", exact: true }).click();
  await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"))).toBeNull();
  expect(await page.evaluate(key => localStorage.getItem(key), bridgeSaveKey)).toBeNull();
});

for (const system of ["acol-foundation", "standard-american"] as const) {
  test(`independent Bridge ${system} reviews a completed board and returns to the saved match`, async ({ page }, info) => {
    await page.setViewportSize({ width: system === "acol-foundation" ? 320 : 820, height: system === "acol-foundation" ? 568 : 1180 });
    let session = createBridgeSession(seedFor(system), 1, system);
    while (!bridgeAuctionStatus(session.auctionCalls, 0).complete) session = transitionBridgeSession(session, { type: "make-call" });
    session = transitionBridgeSession(session, { type: "start-play" });
    while (session.fullHand.status !== "complete") {
      session = transitionBridgeSession(session, { type: "play-card", cardId: bridgeLearningPosition(session.fullHand).legalCardIds[0] });
      session = transitionBridgeSession(session, { type: "next-trick" });
    }
    const saved = JSON.stringify(saveBridgeSession(session, "2026-12-02"));
    const action = bridgeBoardRecommendation(session, bridgeCompletedReview(session)).action;
    const title = bridgeDefinitionFor(system).learnSteps.find(step => step.action === action)!.title;
    await page.addInitScript(({ saved, key, system }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, saved);
      localStorage.setItem("barbu.bridgeBiddingSystem.v1", JSON.stringify(system));
    }, { saved, key: bridgeSaveKey, system });
    await page.goto("/");
    await page.getByRole("button", { name: "Open Bridge", exact: true }).click();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await page.getByRole("button", { name: "Continue Bridge", exact: true }).click();
    const before = await page.evaluate(key => localStorage.getItem(key), bridgeSaveKey);
    const reviewButton = page.getByRole("button", { name: "Review your decisions", exact: true });
    const auction = page.getByRole("region", { name: "Your auction in review", exact: true });
    const recap = page.getByRole("region", { name: "Your hand in review", exact: true });
    await expect(recap).toHaveCount(0);
    await expect(reviewButton).toHaveAttribute("aria-expanded", "false");
    await reviewButton.click();
    await expect(page.getByRole("button", { name: "Hide decision review", exact: true })).toHaveAttribute("aria-expanded", "true");
    await expect(auction).toBeVisible();
    await expect(recap).toBeVisible();
    await auction.getByText("See bidding decision", { exact: true }).click();
    await expect(auction.getByRole("region", { name: "Bridge auction history" })).toBeVisible();
    await recap.locator("summary").first().click();
    await expect(recap.locator("details[open] img")).toHaveCount(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath("bridge-independent-review.png"), fullPage: true, scale: "css" });
    await page.getByRole("button", { name: "Hide decision review", exact: true }).click();
    await expect(recap).toHaveCount(0);
    await expect(auction).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Suggested next lesson", exact: true })).toHaveCount(0);
    await expect(reviewButton).toHaveAttribute("aria-expanded", "false");
    await reviewButton.click();
    await page.getByRole("button", { name: `Practise ${title}`, exact: true }).click();
    await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeVisible();
    expect(await page.evaluate(key => localStorage.getItem(key), bridgeSaveKey)).toBe(before);
    expect(await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBeNull();
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await page.getByRole("button", { name: "Continue Bridge", exact: true }).click();
    await expect(reviewButton).toBeVisible();
    await page.getByRole("button", { name: "Next board", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Bridge auction", exact: true })).toBeVisible();
    await expect(reviewButton).toHaveCount(0);
    const next = JSON.parse((await page.evaluate(key => localStorage.getItem(key), bridgeSaveKey))!);
    expect(next.results).toHaveLength(1);
  });
}

test("independent Bridge reviews a passed-out auction and advances without points", async ({ page }) => {
  let session = createBridgeSession(seedFor("acol-foundation", true), 1, "acol-foundation");
  while (!bridgeAuctionStatus(session.auctionCalls, 0).complete) session = transitionBridgeSession(session, { type: "make-call" });
  await page.addInitScript(({ key, saved }) => {
    localStorage.setItem(key, saved);
    localStorage.setItem("barbu.bridgeBiddingSystem.v1", JSON.stringify("acol-foundation"));
  }, { key: bridgeSaveKey, saved: JSON.stringify(saveBridgeSession(session, "2026-12-02")) });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Bridge", exact: true }).click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
  await page.getByRole("button", { name: "Continue Bridge", exact: true }).click();
  await page.getByRole("button", { name: "Review your decisions", exact: true }).click();
  await expect(page.getByRole("region", { name: "Your auction in review" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Your hand in review" })).toHaveCount(0);
  await page.getByRole("button", { name: "Deal again", exact: true }).click();
  const next = JSON.parse((await page.evaluate(key => localStorage.getItem(key), bridgeSaveKey))!);
  expect(next.scores).toEqual({ ns: 0, ew: 0 });
  expect(next.results[0]).toMatchObject({ passedOut: true, score: 0 });
});
