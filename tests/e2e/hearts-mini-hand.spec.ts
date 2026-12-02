import { expect, test } from "@playwright/test";
import { expectTrickReviewLayout } from "../fixtures/trickReviewLayout";
import { heartsDef } from "../../src/games/hearts";

test("Hearts mini-hand fades coaching, reviews actual plays and can be replayed", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  const path = page.getByLabel("Hearts lesson path");
  const first = path.locator('[data-skill="hearts-mini-hand"]');
  const second = path.locator('[data-skill="hearts-mini-hand-void"]');
  await expect(first.getByRole("button")).toHaveCount(1);
  await expect(second.getByRole("button")).toHaveCount(1);
  await expect(first.getByText("Mini-hand", { exact: true })).toBeVisible();
  await expect(second.getByText("Mini-hand", { exact: true })).toBeVisible();
  await expect(path.getByText("Mini-hand", { exact: true })).toHaveCount(2);
  await expect(path.getByRole("button", { name: "Read lesson: Object of Hearts", exact: true })).toBeVisible();
  await expect(path.getByRole("button", { name: "Try cards: Avoid hearts", exact: true })).toBeVisible();
  await first.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("hearts-mini-hands-path.png") });
  await first.getByRole("button", { name: /Play your first tricks/ }).click();
  const table = page.getByLabel("Hearts mini-hand table", { exact: true });
  const hand = page.getByLabel("Your mini-hand");
  const hint = page.getByRole("region", { name: "Turn guidance" });
  const play = page.getByRole("button", { name: "Play card", exact: true });
  const next = page.getByRole("button", { name: "Next trick", exact: true });
  const firstBoard = await table.boundingBox();
  await expect(hand.getByRole("button")).toHaveCount(13);
  await expect(hand.locator(".legal")).toHaveCount(4);
  await expect(hint).toContainText("highlighted clubs");
  await page.screenshot({ path: info.outputPath("hearts-mini-hand-opening.png") });
  await hand.getByRole("button", { name: "A D", exact: true }).click();
  await play.click();
  await expect(hint).toContainText("must follow suit");
  expect((await table.boundingBox())?.height).toBe(firstBoard?.height);
  await hand.getByRole("button", { name: "3 C", exact: true }).click();
  await play.click();
  await expect(hint).toContainText("no penalty points");
  await expect(table.getByRole("group", { name: "Winning card" })).toHaveCount(1);
  await next.click();
  await expect(hand.getByRole("button")).toHaveCount(12);
  await expect(hand.locator(".legal, .illegal")).toHaveCount(0);
  await expect(hint).toContainText("Q♠ is on the table");
  await hand.getByRole("button", { name: "A D", exact: true }).click();
  await play.click();
  await expect(hint).toContainText("You win with A♦ and take the Q♠'s 13 penalty points");
  await expect(table.getByRole("group", { name: "Penalty card", exact: true })).toHaveCount(1);
  await page.screenshot({ path: info.outputPath("hearts-mini-hand-queen-review.png") });
  await next.click();
  await expect(hand.getByRole("button")).toHaveCount(11);
  await expect(hint).toContainText("You're on lead. Choose a card.");
  await expect(hand.locator(".legal, .illegal")).toHaveCount(0);
  await hand.getByRole("button", { name: "6 C", exact: true }).click();
  await play.click();
  await expect(table.getByRole("group", { name: /Winning/ })).toHaveCount(1);
  expect((await table.boundingBox())?.height).toBe(firstBoard?.height);
  await page.getByRole("button", { name: "Finish mini-hand", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Mini-hand complete.");
  await expect(page.getByLabel("Learning summary")).toContainText("three tricks from the same deal");
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(hand.getByRole("button")).toHaveCount(13);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await expect(first).toContainText(/Mini-hand ·\s*Complete/);
  await expect(second).not.toContainText("Complete");
  await expect(page.getByLabel("Hearts course progress")).toContainText(`1 / ${heartsDef.learnSteps.length} complete`);
  expect(await page.evaluate(() => localStorage.getItem("barbu.savedHeartsRun.v1"))).toBeNull();
  expect(errors).toEqual([]);
});

test("Hearts mini-hand and its guided hand action fit on a short screen", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await page.getByRole("button", { name: /Play your first tricks/ }).click();
  const hand = page.getByLabel("Your mini-hand");
  const table = page.getByLabel("Hearts mini-hand table", { exact: true });
  const hint = page.getByRole("region", { name: "Turn guidance" });
  const board = await table.boundingBox();
  for (const [index, card] of ["3 C", "3 D", "5 S"].entries()) {
    await hand.getByRole("button", { name: card, exact: true }).click();
    const play = page.getByRole("button", { name: "Play card", exact: true });
    await expect(play).toBeInViewport({ ratio: 1 });
    await play.click();
    const next = page.getByRole("button", { name: index === 2 ? "Finish mini-hand" : "Next trick", exact: true });
    await expect(next).toBeInViewport({ ratio: 1 });
    expect((await table.boundingBox())?.height).toBe(board?.height);
    await expectTrickReviewLayout(table);
    if (index === 1) {
      await expect(hint).toContainText("wins with K♦ and takes the Q♠'s 13 penalty points");
      await page.screenshot({ path: info.outputPath("hearts-mini-hand-compact.png") });
    }
    await next.click();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  await page.getByRole("tab", { name: "Guided", exact: true }).click();
  const guided = page.getByRole("button", { name: "Start guided hand", exact: true });
  await expect(guided).toBeInViewport({ ratio: 1 });
  await guided.click();
  await expect(page.getByLabel("Your Hearts passing hand")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("barbu.savedHeartsRun.v1"))).toBeNull();
});

test("both mini-hands extend an existing completed course without changing its saved match", async ({ page }, info) => {
  const keys = ["barbu.savedHeartsRun.v1", "barbu.courseProgress.v1"];
  const legacy = Object.fromEntries(heartsDef.learnSteps.filter(step => step.kind !== "mini-hand").map(step => [step.id, true]));
  await page.addInitScript(({ progressKey, legacy }) => {
    if (!localStorage.getItem(progressKey)) localStorage.setItem(progressKey, JSON.stringify(legacy));
  }, { progressKey: keys[1], legacy });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
  await page.getByRole("button", { name: "Play Hearts", exact: true }).click();
  const saved = await page.evaluate(key => localStorage.getItem(key), keys[0]);
  expect(saved).not.toBeNull();
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await expect(page.getByLabel("Hearts course progress")).toContainText(`${heartsDef.learnSteps.length - 2} / ${heartsDef.learnSteps.length} complete`);
  await expect(page.getByLabel("Continue learning")).toContainText("Play your first tricks");
  await page.getByRole("button", { name: "Continue lesson", exact: true }).click();
  const hand = page.getByLabel("Your mini-hand");
  const hint = page.getByRole("region", { name: "Turn guidance" });
  const table = page.getByLabel("Hearts mini-hand table", { exact: true });
  const play = page.getByRole("button", { name: "Play card", exact: true });
  const next = page.getByRole("button", { name: "Next trick", exact: true });
  for (const [index, card] of ["3 C", "3 D", "5 S"].entries()) {
    await hand.getByRole("button", { name: card, exact: true }).click();
    await play.click();
    await page.getByRole("button", { name: index === 2 ? "Finish mini-hand" : "Next trick", exact: true }).click();
  }
  await page.getByRole("button", { name: "Next lesson", exact: true }).click();
  await expect(page.getByLabel("Use a void", { exact: true })).toContainText("1 of 3");
  await expect(hand.getByRole("button")).toHaveCount(12);
  await expect(hand.getByRole("button", { name: / C$/ })).toHaveCount(0);
  await expect(hint).toContainText("You have no clubs left");
  for (const card of ["9 H", "3 S", "2 D"]) {
    await hand.getByRole("button", { name: card, exact: true }).click();
    await play.click();
    if (card === "9 H") await expect(hint).toContainText("you still hold Q♠");
    if (card !== "2 D") await next.click();
  }
  await expect(hint).toContainText("You took 0 points in three tricks. Your 9♥ was legal but left Q♠ in hand.");
  await page.getByRole("button", { name: "Retry mini-hand", exact: true }).click();
  await expect(page.getByLabel("Use a void", { exact: true })).toContainText("1 of 3");
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), keys[1]))
    .toEqual({ ...legacy, "hearts-mini-hand": true });
  await hand.getByRole("button", { name: "Q S", exact: true }).click();
  await play.click();
  await expect(hint).toContainText("Right takes its 13 points");
  await expect(table.getByRole("group", { name: "Penalty card", exact: true })).toHaveCount(1);
  await page.screenshot({ path: info.outputPath("hearts-use-a-void.png") });
  await next.click();
  await expect(hint).toContainText("Now that Q♠ is gone");
  await expect(hand.getByRole("button", { name: "Q S", exact: true })).toHaveCount(0);
  await hand.getByRole("button", { name: "3 S", exact: true }).click();
  await play.click();
  await next.click();
  await expect(hint).toContainText("Choose a card.");
  await hand.getByRole("button", { name: "2 D", exact: true }).click();
  await play.click();
  await expect(hint).toContainText("You discarded Q♠ on clubs");
  await page.getByRole("button", { name: "Finish mini-hand", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Hearts learning path complete.");
  await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  await expect(page.getByLabel("Hearts course progress")).toContainText(`${heartsDef.learnSteps.length} / ${heartsDef.learnSteps.length} complete`);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), keys[1]))
    .toEqual({ ...legacy, "hearts-mini-hand": true, "hearts-mini-hand-void": true });
  expect(await page.evaluate(key => localStorage.getItem(key), keys[0])).toBe(saved);
});
