import { expect, test } from "@playwright/test";
import { startCashWinner } from "../../src/domain/cashWinner";
import { formatCardLabel } from "../../src/presentation/cardDisplay";

for (const viewport of [{ width: 320, height: 568 }, { width: 820, height: 1180 }]) {
  test(`Cash your winner plays three endings and saves the best at ${viewport.width}px`, async ({ page }, info) => {
    const seed = viewport.width === 320 ? 37 : 38;
    await page.setViewportSize(viewport);
    await page.addInitScript(seed => {
      if (!localStorage.getItem("barbu.practiceSeed.v1")) localStorage.setItem("barbu.practiceSeed.v1", String(seed));
    }, seed);
    await page.goto("/");
    await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
    const tile = page.getByRole("button", { name: /^Cash your winner/ });
    await tile.click();
    const board = page.getByRole("region", { name: "Cash your winner cards" });
    const hand = page.getByLabel("Your ending hand", { exact: true });
    const [promote, ruff, sweep] = startCashWinner(seed).positions;
    if (promote.kind !== "promote" || ruff.kind !== "ruff" || sweep.kind !== "sweep") throw Error("Unexpected ending order");
    const select = async (card: { rank: string; suit: string }) => {
      const option = hand.getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true });
      await option.click();
      await expect(option).toHaveAttribute("aria-pressed", "true");
      await expect(option).toHaveCSS("outline-width", "3px");
      for (const other of await hand.locator('button[aria-pressed="false"]').all()) await expect(other).toHaveCSS("opacity", "0.55");
    };
    const play = async (card: { rank: string; suit: string }) => {
      const observedTop = (await board.boundingBox())!.y;
      await select(card);
      await page.getByRole("button", { name: "Play card", exact: true }).click();
      await expect(board.getByRole("img")).toHaveCount(4);
      expect(Math.abs((await board.boundingBox())!.y - observedTop)).toBeLessThanOrEqual(2);
    };
    const nextTrick = page.getByRole("button", { name: "Next trick", exact: true });
    const nextRound = page.getByRole("button", { name: "Next round", exact: true });
    await expect(board.getByRole("heading", { name: "Trick 1 of 2" })).toBeVisible();
    await expect(board.getByRole("img")).toHaveCount(0);
    await play(promote.low);
    await expect(page.getByText(/Lead the higher one first/)).toBeVisible();
    await nextTrick.click();
    await play(promote.high);
    await expect(page.getByText("Ending missed", { exact: true })).toBeVisible();
    await nextRound.click();

    await expect(board.getByRole("heading", { name: "Trick 1 of 3" })).toBeVisible();
    await expect(board.getByRole("img")).toHaveCount(3);
    await expect(page.getByLabel("Cards to track")).toContainText(formatCardLabel(ruff.outsideTrump));
    await page.screenshot({ path: info.outputPath("cash-winner-ruff.png"), scale: "css" });
    await select(ruff.topTrump);
    await select(ruff.lowTrump);
    await expect(hand.getByRole("button", { name: `${ruff.topTrump.rank} ${ruff.topTrump.suit}`, exact: true })).toHaveAttribute("aria-pressed", "false");
    await page.screenshot({ path: info.outputPath("cash-winner-selection.png"), scale: "css" });
    await play(ruff.lowTrump);
    await expect(page.getByText(/The low trump was enough/)).toBeVisible();
    await expect(nextTrick).toBeInViewport();
    await nextTrick.click();
    await play(ruff.topTrump);
    await nextTrick.click();
    await play(ruff.sideWinner);
    await expect(page.getByText("Ending solved", { exact: true })).toBeVisible();
    await nextRound.click();

    await expect(page.getByText("Can you guarantee both tricks?", { exact: true })).toBeVisible();
    await expect(board).toHaveCount(0);
    const split = seed === 38;
    await page.getByRole("button", { name: split ? "Guaranteed" : "Not guaranteed", exact: true }).click();
    await expect(page.getByText(split ? "Correct: both tricks are safe" : "Correct: the sweep isn't guaranteed", { exact: true })).toBeVisible();
    await expect(board.getByRole("heading", { name: "Example: trick 2 of 2", exact: true })).toBeVisible();
    await expect(board.locator(".won").getByRole("img", { name: formatCardLabel(split ? sweep.sideWinner : sweep.outside[0]), exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Trump lead", exact: true }).click();
    await expect(board.getByRole("heading", { name: "Example: trick 1 of 2", exact: true })).toBeVisible();
    await page.screenshot({ path: info.outputPath("cash-winner-sweep.png"), scale: "css" });
    expect(await page.evaluate(() => localStorage.getItem("barbu.cashWinnerBest.v1"))).toBeNull();
    await page.getByRole("button", { name: "Results", exact: true }).click();
    await expect(page.getByLabel("Cash your winner result", { exact: true })).toContainText("2 of 3 endings solved");
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.cashWinnerBest.v1")!))).toEqual({ best: 2 });
    await page.screenshot({ path: info.outputPath("cash-winner-result.png"), scale: "css" });
    const playAgain = page.getByRole("button", { name: "Play again", exact: true });
    const replayBounds = (await playAgain.boundingBox())!;
    expect(replayBounds.y + replayBounds.height).toBeGreaterThan(viewport.height - 96);
    await playAgain.click();
    await expect(board.getByRole("heading", { name: "Trick 1 of 2" })).toBeVisible();
    await expect(hand.getByRole("button")).toHaveCount(2);
    await page.reload();
    await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
    await expect(tile).toContainText("Best 2/3");
  });
}
