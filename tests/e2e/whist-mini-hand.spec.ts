import { expect, test } from "@playwright/test";
import { expectTrickReviewLayout } from "../fixtures/trickReviewLayout";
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
  await expect(page.getByLabel("Whist course progress")).toContainText(`${whistDef.learnSteps.length - 1} / ${whistDef.learnSteps.length} complete`);
  await expect(page.getByLabel("Continue learning")).toContainText(whistReturnMiniHand.title);
  await page.getByRole("button", { name: "Continue lesson", exact: true }).click();
  const hand = page.getByLabel("Your mini-hand");
  const guide = page.getByRole("region", { name: "Turn guidance" });
  const table = page.getByLabel("Whist mini-hand table");
  const play = page.getByRole("button", { name: "Play card", exact: true });
  const layout = (await table.boundingBox())!;
  for (const { first, second, onLead, feedback, screenshot } of [
    { first: "4 C", second: "4 S", onLead: false, feedback: "Your side: 0 of 2. Your 4♣ lost the first trick.", screenshot: "lost-lead" },
    { first: "A C", second: "4 S", onLead: true, feedback: "Your side: 1 of 2. You won the lead but switched to spades.", screenshot: "switch" },
    { first: "A C", second: "4 C", onLead: true, feedback: "Your side: 2 of 2. You returned clubs. North wins with K♣.", screenshot: "return" },
  ]) {
    await expect(page.getByText("Trump: hearts", { exact: true })).toBeVisible();
    await expect(guide).toContainText("Goal: win this trick and lead a club back");
    await expect(hand.locator(".legal")).toHaveCount(4);
    if (screenshot === "return") {
      await hand.getByRole("button", { name: "4 S", exact: true }).click();
      await play.click();
      await expect(guide).toContainText("You have clubs, so you must follow suit.");
    }
    await hand.getByRole("button", { name: first, exact: true }).click();
    await expect(play).toBeInViewport({ ratio: 1 });
    await play.click();
    await expect(guide).toContainText(onLead ? "now you lead" : "West leads next");
    await page.getByRole("button", { name: "Next trick", exact: true }).click();
    const aceOfSpades = table.getByRole("img", { name: "A♠", exact: true });
    await expect(aceOfSpades).toHaveCount(onLead ? 0 : 1);
    await expect(hand.locator(".legal, .illegal")).toHaveCount(0);
    await expect(guide).toContainText(onLead ? "You lead. You can play any card." : "West led spades. Choose a card.");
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
    await expectTrickReviewLayout(table);
    const met = screenshot === "return";
    const finish = page.getByRole("button", { name: met ? "Finish mini-hand" : "Retry mini-hand", exact: true });
    await expect(finish).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath(`whist-mini-${screenshot}.png`), scale: "css" });
    await finish.click();
    if (met) await expect(page.getByRole("status")).toHaveText("Whist learning path complete.");
    else {
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1")!))).toEqual(prior);
      await expect(hand.getByRole("button")).toHaveCount(13);
    }
  }
  await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  await expect(page.getByLabel("Whist course progress")).toContainText(`${whistDef.learnSteps.length} / ${whistDef.learnSteps.length} complete`);
  expect(await page.evaluate(key => localStorage.getItem(key), whistSaveKey)).toBe(saved);
  expect(await page.evaluate(key => localStorage.getItem(key), learningEvidenceKey)).toBeNull();
});
