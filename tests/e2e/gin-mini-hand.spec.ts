import { expect, test } from "@playwright/test";
import { createGinSession } from "../../src/domain/ginRummySession";
import { ginSaveKey, saveGinSession } from "../../src/persistence/ginRummySave";
import { learningEvidenceKey } from "../../src/persistence/learningEvidence";
import { ginTopics } from "../../src/games/ginRummy";

test("Gin mini-hand connects two turns, keeps the table stable, and preserves the match", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const saved = JSON.stringify(saveGinSession(createGinSession(9), "2026-11-23"));
  await page.addInitScript(({ key, saved }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, saved);
  }, { key: ginSaveKey, saved });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Gin Rummy", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  const step = page.locator('[data-skill="gin-build-run"]');
  await expect(step.getByText("Mini-hand", { exact: true })).toBeVisible();
  await step.getByRole("button").click();
  const actions = page.getByLabel("Gin turn actions");
  const hand = page.getByLabel("Your Gin Rummy hand", { exact: true });
  const guide = page.getByRole("region", { name: "Turn guidance" });
  const take = page.getByRole("button", { name: "Take upcard", exact: true }).last();
  const discard = actions.getByRole("button", { name: "Discard", exact: true });
  const stock = actions.getByRole("button", { name: "Draw stock", exact: true });
  const board = page.locator(".gin-table");
  const size = (await board.boundingBox())!;
  await expect(stock).toBeInViewport({ ratio: 1 });
  await expect(guide).toContainText("Two cards aren't a run yet.");
  await expect(page.getByRole("img", { name: "J♠", exact: true })).toHaveCount(0);
  for (const [card, secondDraw, result, detail, goal] of [
    ["Q S", take, "37 to 42", "The run broke up", false],
    ["K C", stock, "37 to 42", "still need J♠", false],
    ["K C", take, "37 to 12", "Run: J♠, Q♠, K♠", true],
  ] as const) {
    await take.click();
    await hand.getByRole("button", { name: "K S", exact: true }).click();
    await expect(discard).toBeDisabled();
    await hand.getByRole("button", { name: card, exact: true }).click();
    await expect(discard).toBeInViewport({ ratio: 1 });
    await discard.click();
    await expect(guide).toContainText("Deadwood: 37 to 37.");
    await expect(guide).not.toContainText("J♠");
    await actions.getByRole("button", { name: "Next turn", exact: true }).click();
    await expect(guide).toContainText("Barbu discarded J♠. Choose a draw.");
    await expect(page.locator(".contract-status")).toContainText("Turn 2 of 2");
    await secondDraw.click();
    await expect(guide).toContainText("Choose a discard.");
    await hand.getByRole("button", { name: "5 H", exact: true }).click();
    await discard.click();
    await expect(guide).toContainText("Deadwood: " + result);
    await expect(guide).toContainText(detail);
    expect((await board.boundingBox())?.height).toBeCloseTo(size.height, 0);
    const finish = actions.getByRole("button", { name: goal ? "Finish mini-hand" : "Retry mini-hand", exact: true });
    await expect(finish).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath(`gin-mini-hand-${card.replace(" ", "")}.png`), scale: "css" });
    await finish.click();
    if (goal) await expect(page.getByRole("status")).toHaveText("Mini-hand complete.");
    else {
      await expect(page.locator(".contract-status")).toContainText("Turn 1 of 2");
      await expect(guide).toContainText("Goal: build a spade run");
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1") ?? "{}"))).not.toHaveProperty("gin-build-run");
    }
  }
  await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  await expect(step).toContainText("Complete");
  await expect(page.getByLabel("Gin Rummy course progress")).toContainText(`1 / ${ginTopics.length + 1} complete`);
  expect(await page.evaluate(key => localStorage.getItem(key), learningEvidenceKey)).toBeNull();
  expect(await page.evaluate(key => localStorage.getItem(key), ginSaveKey)).toBe(saved);
});

test("players with the prior seven Gin lessons complete can start the mini-hand and leave without credit", async ({ page }) => {
  const prior = Object.fromEntries(ginTopics.map(topic => [topic.id, true]));
  await page.addInitScript(prior => localStorage.setItem("barbu.courseProgress.v1", JSON.stringify(prior)), prior);
  await page.goto("/");
  await page.getByRole("button", { name: "Open Gin Rummy", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await expect(page.getByLabel("Gin Rummy course progress")).toContainText(`${ginTopics.length} / ${ginTopics.length + 1} complete`);
  await expect(page.getByLabel("Continue learning")).toContainText("Build a run over two turns");
  await page.getByRole("button", { name: "Continue lesson", exact: true }).click();
  await page.getByLabel("Gin turn actions").getByRole("button", { name: "Draw stock", exact: true }).click();
  await expect(page.getByLabel("Your Gin Rummy hand").getByRole("button")).toHaveCount(11);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1")!))).toEqual(prior);
});
