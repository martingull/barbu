import { expect, test } from "@playwright/test";
import { heartsDef, heartsStrategyTopics } from "../../src/games/hearts";
import { heartsStrategySteps } from "../../src/lessons/hearts/strategy";
import { drillDecision } from "../../src/lessons/drillDecision";
import { createHeartsSession } from "../../src/domain/heartsSession";
import { heartsSaveKey, saveHeartsSession } from "../../src/persistence/heartsSave";

for (const topic of heartsStrategyTopics) {
  test(`Hearts strategy: ${topic.title} teaches, reinforces and reviews without replacing a saved match`, async ({ page }, info) => {
    await page.setViewportSize(info.project.name === "iphone-xr" ? { width: 320, height: 568 } : { width: 360, height: 740 });
    const saved = JSON.stringify(saveHeartsSession(createHeartsSession(9), "2026-12-02"));
    const progress = Object.fromEntries(heartsDef.learnSteps.filter(step => !heartsStrategyTopics.some(item => item.id === step.id)).map(step => [step.id, true]));
    await page.addInitScript(({ key, saved, progress }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, saved);
      if (!localStorage.getItem("barbu.courseProgress.v1")) localStorage.setItem("barbu.courseProgress.v1", JSON.stringify(progress));
    }, { key: heartsSaveKey, saved, progress });
    await page.goto("/");
    await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    await expect(page.getByLabel("Continue learning")).toContainText(heartsStrategyTopics[0].title);
    await page.locator(`[data-skill="${topic.id}"] .lesson-topic`).click();
    await page.getByRole("button", { name: "See example", exact: true }).click();
    await page.getByRole("button", { name: "Try cards", exact: true }).click();
    const hand = page.getByLabel("Your drill hand", { exact: true });
    const steps = heartsStrategySteps(topic.action);
    for (const [index, step] of steps.entries()) {
      const select = async (position: typeof step, clean: boolean) => {
        const choice = position.trick.hand.find(card => position.trick.legalCardIds.includes(card.id) && drillDecision(position, card).result.clean === clean)!;
        await hand.getByRole("button", { name: `${choice.rank} ${choice.suit}`, exact: true }).click();
        await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeInViewport({ ratio: 1 });
        const board = position.contextSummary ? await page.locator(".play-board-region").boundingBox() : null;
        await page.getByRole("button", { name: "Check answer", exact: true }).click();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        if (position.contextSummaryAfterByCard?.[choice.id]) {
          const summary = page.getByLabel("Decision context");
          await expect(summary).toBeInViewport({ ratio: 1 });
          await expect(summary.locator("strong")).toHaveText(position.contextSummaryAfterByCard[choice.id].map(item => item.value));
          const after = await page.locator(".play-board-region").boundingBox();
          if (board && after) {
            expect(Math.abs(after.height - board.height)).toBeLessThanOrEqual(1);
            expect(Math.abs(after.y - board.y)).toBeLessThanOrEqual(1);
          }
        }
      };
      await select(step, index !== 2);
      if (index === 2) {
        const retry = page.getByRole("button", { name: "Try another example", exact: true });
        await expect(retry).toBeInViewport({ ratio: 1 });
        await page.screenshot({ path: info.outputPath("strategy-feedback.png"), fullPage: true, scale: "css" });
        await retry.click();
        await select(step.followUp!, true);
      }
      await page.getByRole("button", { name: index === 2 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await expect(page.getByRole("status")).toHaveText("Topic complete.");
    await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
    expect(await page.evaluate(key => localStorage.getItem(key), heartsSaveKey)).toBe(saved);
    await expect(page.locator(`[data-skill="${topic.id}"]`)).toContainText("Complete");
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, step] of steps.entries()) {
      const companion = step.followUp!;
      const choice = companion.trick.hand.find(card => drillDecision(companion, card).result.clean)!;
      await expect(page.getByText("Worked example", { exact: true })).toHaveCount(0);
      await page.getByLabel("Your drill hand", { exact: true }).getByRole("button", { name: `${choice.rank} ${choice.suit}`, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.locator(".outcome")).toHaveText("Good");
      await page.getByRole("button", { name: index === steps.length - 1 ? "Finish review" : "Next decision", exact: true }).click();
    }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    expect(await page.evaluate(key => localStorage.getItem(key), heartsSaveKey)).toBe(saved);
  });
}
