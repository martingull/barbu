import { expect, test } from "@playwright/test";
import { heartsMemoryAnswer, heartsMemoryEvidence, heartsMemoryVoid, startHeartsMemory } from "../../src/domain/heartsMemoryChallenge";
import { formatCardLabel } from "../../src/presentation/cardDisplay";
import { scoreSeatLabel } from "../../src/presentation/scorePresentation";

for (const viewport of [{ width: 320, height: 568 }, { width: 820, height: 1180 }]) {
  test(`Dodge the points plays and reviews five Hearts rounds at ${viewport.width}px`, async ({ page }, info) => {
    const seed = viewport.width === 320 ? 12 : 15;
    await page.setViewportSize(viewport);
    await page.addInitScript(seed => {
      localStorage.setItem("barbu.practiceSeed.v1", String(seed));
      localStorage.setItem("barbu.heartsMemoryBest.v1", JSON.stringify({ best: 3 }));
    }, seed);
    await page.goto("/");
    await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
    const tile = page.getByRole("button", { name: /^Dodge the points/ });
    await expect(tile).toContainText("5 rounds");
    await expect(tile).toContainText("Hearts ·");
    await tile.click();
    await expect(page.getByRole("heading", { name: "Dodge the points", exact: true })).toBeVisible();
    await expect(page.getByText("Hearts · No trumps", { exact: true })).toBeVisible();
    const board = page.getByRole("region", { name: "Dodge the points cards" });
    for (const [i, round] of startHeartsMemory(seed).rounds.entries()) {
      await expect(board.getByRole("heading", { name: "Watch: trick 1 of 2" })).toBeVisible();
      await expect(board.getByRole("img")).toHaveCount(4);
      const y = (await board.boundingBox())!.y;
      await page.getByRole("button", { name: "Next trick", exact: true }).click();
      await expect(board.getByRole("heading", { name: "Watch: trick 2 of 2" })).toBeVisible();
      await page.getByRole("button", { name: "Answer from memory" }).click();
      await expect(board.getByRole("img")).toHaveCount(round.kind === "moon" ? 3 : 0);
      await expect(board.locator(".card-back")).toHaveCount(round.kind === "moon" ? 0 : 4);
      expect(Math.abs((await board.boundingBox())!.y - y)).toBeLessThanOrEqual(2);
      if (round.kind === "void") {
        const seat = heartsMemoryEvidence(round)!.seat;
        await page.getByRole("group", { name: "Possible players" }).getByRole("button", { name: scoreSeatLabel(seat), exact: true }).click();
      } else {
        const correct = heartsMemoryAnswer(round);
        const choice = round.hands.You.find(card => i === 0 ? card.id !== correct : card.id === correct)!;
        await page.getByLabel(round.kind === "moon" ? "Your reply" : "Possible leads")
          .getByRole("button", { name: `${choice.rank} ${choice.suit}`, exact: true }).click();
      }
      await expect(page.getByText(i === 0 ? "Not quite" : "Correct", { exact: true })).toBeVisible();
      const clueIndex = round.kind === "safe-suit" ? heartsMemoryVoid(round)!.index : 0;
      await expect(board.getByRole("heading", { name: `Review: trick ${clueIndex + 1} of 2` })).toBeVisible();
      const evidence = heartsMemoryEvidence(round) ?? (round.kind === "last-heart" ? heartsMemoryVoid(round)?.play : undefined);
      if (round.kind === "moon") {
        await expect(board.locator(".won").getByRole("img", { name: formatCardLabel(evidence!.card), exact: true })).toBeVisible();
      } else if (evidence) {
        await expect(board.locator(".clue-card").getByRole("img", { name: formatCardLabel(evidence.card), exact: true })).toBeVisible();
      }
      const advance = page.getByRole("button", { name: i === 4 ? "Results" : "Next round", exact: true });
      await expect(advance).toBeInViewport();
      if (round.kind === "last-heart") await page.screenshot({ path: info.outputPath("dodge-the-points-review.png"), scale: "css" });
      await page.getByRole("button", { name: clueIndex === 0 ? "Second trick" : "First trick", exact: true }).click();
      await expect(board.getByRole("heading", { name: `Review: trick ${clueIndex === 0 ? 2 : 1} of 2` })).toBeVisible();
      await expect(board.locator(".clue-card")).toHaveCount(0);
      if (round.kind === "moon") {
        await page.getByRole("button", { name: "Your play", exact: true }).click();
        await expect(board.getByRole("img")).toHaveCount(4);
        await expect(board.locator(".won").getByRole("img", { name: seed === 12 ? "A♣" : "K♣", exact: true })).toBeVisible();
        await page.screenshot({ path: info.outputPath("dodge-the-points-moon.png"), scale: "css" });
      }
      await advance.click();
    }
    await expect(page.getByLabel("Dodge the points result", { exact: true })).toContainText("4 of 5 rounds solved");
    await page.getByRole("button", { name: "Play again" }).click();
    await expect(board.getByRole("heading", { name: "Watch: trick 1 of 2" })).toBeVisible();
    await page.reload();
    await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
    await expect(tile).toContainText("Best 4/5");
  });
}
