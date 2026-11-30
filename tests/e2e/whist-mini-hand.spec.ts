import { expect, test } from "@playwright/test";
import { createWhistSession } from "../../src/domain/whistSession";
import { whistDef, whistReturnMiniHand } from "../../src/games/whist";
import { learningEvidenceKey } from "../../src/persistence/learningEvidence";
import { saveWhistSession, whistSaveKey } from "../../src/persistence/whistSave";

test("Whist mini-hand lets the first trick determine whether the learner can return the suit", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const saved = JSON.stringify(saveWhistSession(createWhistSession(7, "rubber"), "now"));
  const prior = Object.fromEntries(whistDef.learnSteps.filter(step => step.kind !== "mini-hand").map(step => [step.id, true]));
  await page.addInitScript(({ key, saved, prior }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, saved);
    if (!localStorage.getItem("barbu.courseProgress.v1")) localStorage.setItem("barbu.courseProgress.v1", JSON.stringify(prior));
  }, { key: whistSaveKey, saved, prior });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Whist", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  const step = page.locator(`[data-skill="${whistReturnMiniHand.id}"]`);
  await expect(step.getByText("Mini-hand", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Whist course progress")).toContainText("7 / 8 complete");
  await expect(page.getByLabel("Continue learning")).toContainText(whistReturnMiniHand.title);
  await page.getByRole("button", { name: "Continue lesson", exact: true }).click();
  const hand = page.getByLabel("Your mini-hand");
  const guide = page.getByRole("region", { name: "Turn guidance" });
  const table = page.getByLabel("Whist mini-hand table");
  const play = page.getByRole("button", { name: "Play card", exact: true });
  const layout = (await table.boundingBox())!;
  for (const { first, second, onLead, feedback, screenshot } of [
    { first: "A C", second: "4 C", onLead: true, feedback: "You returned clubs. Barbu wins with K♣.", screenshot: "return" },
    { first: "A C", second: "4 S", onLead: true, feedback: "You switched to spades. Right wins with Q♠.", screenshot: "switch" },
    { first: "4 C", second: "4 S", onLead: false, feedback: "Left wins with A♠.", screenshot: "lost-lead" },
  ]) {
    await expect(page.getByText("Trump: hearts", { exact: true })).toBeVisible();
    await expect(guide).toContainText("Left still to come");
    await expect(hand.locator(".legal")).toHaveCount(4);
    if (screenshot === "return") {
      await hand.getByRole("button", { name: "4 S", exact: true }).click();
      await play.click();
      await expect(guide).toContainText("You have clubs, so you must follow suit.");
    }
    await hand.getByRole("button", { name: first, exact: true }).click();
    await expect(play).toBeInViewport({ ratio: 1 });
    await play.click();
    await expect(guide).toContainText(onLead ? "now you lead" : "Left leads next");
    await page.getByRole("button", { name: "Next trick", exact: true }).click();
    const aceOfSpades = table.getByRole("img", { name: "A♠", exact: true });
    await expect(aceOfSpades).toHaveCount(onLead ? 0 : 1);
    await expect(hand.locator(".legal, .illegal")).toHaveCount(0);
    await expect(guide).toContainText(onLead ? "You lead. You can play any card." : "Left led spades. Choose a card.");
    if (!onLead) {
      const illegal = hand.getByRole("button", { name: "6 C", exact: true });
      await illegal.click();
      await play.click();
      const correction = guide.getByText("You have spades, so you must follow suit.", { exact: true });
      await expect(correction).toBeInViewport({ ratio: 1 });
      await expect(aceOfSpades).toBeVisible();
      await expect(illegal).toBeVisible();
      await expect(table.getByRole("group", { name: "Winning card", exact: true })).toHaveCount(0);
      await page.screenshot({ path: info.outputPath("whist-mini-follow-suit-correction.png"), scale: "css" });
    }
    await hand.getByRole("button", { name: second, exact: true }).click();
    await play.click();
    await expect(guide).toContainText(feedback);
    expect((await table.boundingBox())?.height).toBeCloseTo(layout.height, 0);
    await expect(table.getByRole("group", { name: "Winning card", exact: true })).toHaveCount(1);
    const finish = page.getByRole("button", { name: "Finish mini-hand", exact: true });
    await expect(finish).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath(`whist-mini-${screenshot}.png`), scale: "css" });
    await finish.click();
    await expect(page.getByRole("status")).toHaveText("Whist learning path complete.");
    if (onLead) await page.getByRole("button", { name: "Try again", exact: true }).click();
  }
  await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  await expect(page.getByLabel("Whist course progress")).toContainText("8 / 8 complete");
  expect(await page.evaluate(key => localStorage.getItem(key), whistSaveKey)).toBe(saved);
  expect(await page.evaluate(key => localStorage.getItem(key), learningEvidenceKey)).toBeNull();
});
