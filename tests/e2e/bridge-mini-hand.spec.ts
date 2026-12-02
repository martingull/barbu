import { expect, test } from "@playwright/test";
import { expectTrickReviewLayout } from "../fixtures/trickReviewLayout";
import { bridgeEntryMiniHand } from "../../src/games/bridge";

test("using the entry too early offers a retry without credit", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Bridge", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await page.locator(`[data-skill="${bridgeEntryMiniHand.id}"] .lesson-topic`).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const dummy = page.getByLabel("North dummy hand", { exact: true });
  await dummy.getByRole("button", { name: "K C" }).click();
  await button("Play card").click();
  await expect(page.getByText("Follow the led suit from the hand whose turn it is.")).toBeVisible();
  for (const [i, pair] of [["A D", "3 D"], ["Q C", "2 C"], ["2 D", "K D"], ["2 H", "K C"]].entries()) {
    for (const card of pair) {
      await button(card).click();
      await button("Play card").click();
    }
    if (!i) {
      await expect(page.getByLabel("Trick explained")).toContainText("Your way back to dummy is gone");
      await expectTrickReviewLayout(page.getByLabel("Current trick", { exact: true }));
      await page.screenshot({ path: info.outputPath("bridge-winner-review.png"), scale: "css" });
    }
    if (i < 3) await button("Next trick").click();
  }
  await expect(button("Finish mini-hand")).toHaveCount(0);
  await button("Retry mini-hand").click();
  await expect(dummy.getByRole("button")).toHaveCount(4);
  await expect(page.getByRole("heading", { name: bridgeEntryMiniHand.title })).toBeInViewport({ ratio: 1 });
  await expect(button("Play card")).toBeInViewport({ ratio: 1 });
  const prompt = await page.getByRole("region", { name: "Turn guidance" }).boundingBox();
  const card = await dummy.getByRole("button").first().boundingBox();
  expect(card!.y).toBeGreaterThanOrEqual(prompt!.y + prompt!.height - 1);
  await page.screenshot({ path: info.outputPath("bridge-save-entry.png") });
  await button("Table").first().click();
  expect(await page.evaluate(id => JSON.parse(localStorage.getItem("barbu.courseProgress.v1") ?? "{}")[id],
    bridgeEntryMiniHand.id)).toBeUndefined();
});
