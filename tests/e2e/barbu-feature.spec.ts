import { expect, test } from "@playwright/test";
import { guidedLessons } from "../../src/lessons/catalog";
import { barbuDef } from "../../src/games/barbu";
import { barbuStrategySteps, isBarbuStrategyAction } from "../../src/lessons/barbu/learning";
import { barbuCourses } from "../../src/lessons/barbu/courses";

test("Barbu review survives learning hands and other games without sharing their state", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  const key = "barbu.savedPlayRun.v1";
  await page.goto("/");
  await page.getByRole("button", { name: "Open Barbu", exact: true }).click();
  await page.getByRole("button", { name: "Play Barbu", exact: true }).click();
  await page.screenshot({ path: info.outputPath("barbu-intro.png"), fullPage: true });
  await page.getByRole("button", { name: "Start hand", exact: true }).click();
  await page.locator(".full-hand-card.legal").first().click();
  await page.getByRole("button", { name: "Play card", exact: true }).click();
  await expect(page.getByRole("button", { name: "Next trick", exact: true })).toBeVisible();
  const saved = await page.evaluate(key => localStorage.getItem(key), key);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await page.getByRole("button", { name: /^Try cards: Domino\b/ }).click();
  await expect(page.getByLabel("Domino drill layout")).toBeVisible();
  await page.getByLabel("Your drill hand", { exact: true }).getByRole("button", { name: "7 H", exact: true }).click();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  await page.screenshot({ path: info.outputPath("barbu-domino.png"), fullPage: true });
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(saved);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
  await page.getByRole("button", { name: "Play Hearts", exact: true }).click();
  await page.reload();
  await page.getByRole("button", { name: "Open Barbu", exact: true }).click();
  await page.getByRole("button", { name: "Continue Play Barbu", exact: true }).click();
  await expect(page.getByRole("button", { name: "Next trick", exact: true })).toBeVisible();
  const restored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key);
  expect(restored.fullHand).toEqual(JSON.parse(saved!).fullHand);
  await page.getByRole("button", { name: "Next trick", exact: true }).click();
  await page.screenshot({ path: info.outputPath("barbu-resumed-hand.png"), fullPage: true });
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(page.locator(".full-hand-cards")).toBeVisible();
  await expect(page.getByRole("button", { name: "Play card", exact: true })).toBeInViewport();
  await page.screenshot({ path: info.outputPath("barbu-compact-hand.png"), fullPage: true });
  expect(errors).toEqual([]);
});

test("Barbu courses retain progress through reference navigation and compact-screen remounts", async ({ page }, info) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Barbu", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  for (const [index, step] of barbuDef.learnSteps.entries()) {
    await page.getByRole("button", { name: /^Game rules\b/ }).click();
    await page.getByRole("button", { name: "Continue path", exact: true }).click();
    if (step.kind === "mini-hand") {
      const hand = page.getByLabel("Your mini-hand");
      for (const card of ["7 D", "A H"]) {
        await hand.getByRole("button", { name: card, exact: true }).click();
        await page.getByRole("button", { name: "Play card", exact: true }).click();
        if (card === "A H") {
          await expect(page.getByLabel("Trick explained")).toContainText("lost 10 points");
          await page.screenshot({ path: info.outputPath("barbu-mini-retry.png") });
        }
        await page.getByRole("button", { name: card === "A H" ? "Retry mini-hand" : "Next trick", exact: true }).click();
      }
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1")!))).not.toHaveProperty(step.id);
      for (const card of ["A H", "7 D"]) {
        await page.getByLabel("Your mini-hand").getByRole("button", { name: card, exact: true }).click();
        await page.getByRole("button", { name: "Play card", exact: true }).click();
        await page.getByRole("button", { name: card === "7 D" ? "Finish mini-hand" : "Next trick", exact: true }).click();
      }
      await expect(page.getByRole("status")).not.toHaveText("Barbu learning path complete.");
      await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
      continue;
    }
    const interactive = barbuCourses.find(course => course.pathStepId === step.id)?.example.interactiveSteps ?? [];
    if (!isBarbuStrategyAction(step.action)) {
      await page.getByRole("button", { name: interactive.length ? "Play example" : "See example", exact: true }).click();
    if (index === 6) {
      await page.screenshot({ path: info.outputPath("barbu-domino-example.png"), fullPage: true });
      const panel = await page.locator(".table-play-panel").boundingBox();
      const laneBottom = await page.locator(".domino-layout > div").evaluateAll(lanes => Math.max(...lanes.map(lane => lane.getBoundingClientRect().bottom)));
      expect(laneBottom + 4).toBeLessThanOrEqual(panel!.y);
    }
      if (!interactive.length) await page.getByRole("button", { name: "Try cards", exact: true }).click();
    }
    const tricks = isBarbuStrategyAction(step.action) ? barbuStrategySteps(step.action).map(step => step.trick) : [...interactive.map(step => step.trick), ...guidedLessons.find(lesson => lesson.id === step.lessonId)!.tricks];
    for (const [decision, trick] of tricks.entries()) {
      await expect(page.locator(".contract-status")).toContainText(`${decision + 1} of ${tricks.length}`);
      await expect(page.locator(".full-hand-card.selected")).toHaveCount(0);
      const card = trick.hand.find(card => trick.cardOutcomes[card.id] === "good") ?? trick.hand.find(card => trick.legalCardIds.includes(card.id))!;
      await page.getByLabel("Your drill hand", { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      const next = page.getByRole("button", { name: decision === tricks.length - 1 ? "Finish topic" : "Next decision", exact: true });
      await expect(next).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (decision === 0) await page.screenshot({ path: info.outputPath(`${step.id}-guided.png`), fullPage: true });
      await next.click();
    }
    await expect(page.getByRole("status")).toHaveText(index === barbuDef.learnSteps.length - 1 ? "Barbu learning path complete." : "Topic complete.");
    await expect(page.getByLabel("Learning summary")).toContainText(`of ${tricks.length} decisions matched the lesson's goal`);
    await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
    await expect(page.getByLabel("Barbu course progress")).toContainText(`${index + 1} / ${barbuDef.learnSteps.length} complete`);
  }
  await page.reload();
  await page.getByRole("button", { name: "Open Barbu", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await expect(page.getByLabel("Barbu course progress")).toContainText(`${barbuDef.learnSteps.length} / ${barbuDef.learnSteps.length} complete`);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw Error("Storage blocked"); }; });
  await page.getByRole("button", { name: /^Review results/ }).click();
  await page.getByRole("button", { name: "Finish review", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Learn", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
