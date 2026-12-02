import { expect, test } from "@playwright/test";
import { expectTrickReviewLayout } from "../fixtures/trickReviewLayout";
import { createBarbuMiniHand } from "../../src/domain/barbuMiniHand";
import { barbuExitMiniHand } from "../../src/games/barbu";
import { beloteTensMiniHand } from "../../src/games/belote";
import { euchreDrawMiniHand } from "../../src/games/euchre";

const barbuHand = createBarbuMiniHand().fullHand;
const barbuCard = barbuHand.playerHand.find(card => card.id === barbuHand.legalCardIds[0])!;

for (const { game, skill, card, url } of [
  { game: "Barbu", skill: barbuExitMiniHand.id, card: `${barbuCard.rank} ${barbuCard.suit}`, url: "/" },
  { game: "Belote", skill: beloteTensMiniHand.id, card: "10 S", url: "/" },
  { game: "Euchre", skill: euchreDrawMiniHand.id, card: "J H", url: "/?preview=euchre&tab=learn" }
]) {
  test(`${game} winner and card labels fit on a compact screen`, async ({ page }, info) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(url);
    if (url === "/") {
      await page.getByRole("button", { name: `Open ${game}`, exact: true }).click();
      await page.getByRole("tab", { name: "Learn", exact: true }).click();
    }
    await page.locator(`[data-skill="${skill}"] .lesson-topic`).click();
    const table = page.getByLabel(`${game} mini-hand table`, { exact: true });
    const board = await table.boundingBox();
    await page.getByLabel("Your mini-hand", { exact: true }).getByRole("button", { name: card, exact: true }).click();
    await page.getByRole("button", { name: "Play card", exact: true }).click();
    await expectTrickReviewLayout(table);
    expect((await table.boundingBox())?.height).toBeCloseTo(board!.height, 0);
    await expect(page.getByRole("button", { name: "Next trick", exact: true })).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath(`${game.toLowerCase()}-winner-review.png`), scale: "css" });
  });
}
