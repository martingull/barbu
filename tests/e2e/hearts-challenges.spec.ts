import { expect, test } from "@playwright/test";
import { createHeartsSession } from "../../src/domain/heartsSession";
import { heartsSaveKey, saveHeartsSession } from "../../src/persistence/heartsSave";

for (const width of [320, 360, 820]) {
  test(`all Hearts challenges are listed without selecting a mission at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : width === 360 ? 740 : 1180 });
    const saved = JSON.stringify(saveHeartsSession(createHeartsSession(8), "now"));
    await page.addInitScript(({ key, saved }) => localStorage.setItem(key, saved), { key: heartsSaveKey, saved });
    await page.goto("/");
    await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    const challenge = page.getByRole("region", { name: "Challenges" });
    await expect(challenge).toContainText("Finish a match against Jack");
    await expect(challenge).toContainText("0/6");
    await expect(challenge.getByRole("listitem")).toHaveCount(6);
    await expect(challenge.getByRole("listitem").filter({ hasText: "Win a match against Barbu" })).toHaveAttribute("data-complete", "false");
    await expect(challenge.getByRole("button")).toHaveCount(0);
    await expect(page.getByRole("radio", { name: "Barbu, Hard" })).toBeChecked();
    if (width >= 360) await expect(page.getByRole("button", { name: "Continue Hearts", exact: true })).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath(`hearts-challenge-${width}.png`), fullPage: true, scale: "css" });
    await page.getByRole("group", { name: "New match opponents" }).getByText("Jack of Clubs", { exact: true }).click();
    await expect(page.getByRole("radio", { name: "Jack of Clubs, Easy" })).toBeChecked();
    expect(await page.evaluate(key => localStorage.getItem(key), heartsSaveKey)).toBe(saved);
    await expect(challenge.getByRole("button")).toHaveCount(0);
    await page.getByRole("button", { name: "Continue Hearts", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("Hard");
    await expect(challenge).toHaveCount(0);
  });
}

test("all completed challenges remain complete and never lock ordinary play", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("barbu.matchRecords.hearts.v1", JSON.stringify([
    { id: "jack", profile: "jack", stars: 3, won: true, score: 10, highlights: {} },
    { id: "lady", profile: "dame", stars: 3, won: true, score: 10, highlights: { cleanHands: 1 } },
    { id: "barbu", profile: "barbu", stars: 3, won: true, score: 10, highlights: { moonShots: 1 } }
  ])));
  await page.goto("/");
  await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
  const challenge = page.getByRole("region", { name: "Challenges" });
  await expect(challenge).toContainText("6/6");
  await expect(challenge.locator("li[data-complete='true']")).toHaveCount(6);
  await expect(challenge.getByRole("button")).toHaveCount(0);
  await expect(page.getByRole("group", { name: "New match opponents" }).getByRole("radio")).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Play Hearts", exact: true })).toBeEnabled();
});
