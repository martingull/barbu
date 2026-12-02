import { expect, test } from "@playwright/test";
import { tarotDef } from "../../src/games/tarot";
import { tarotLesson } from "../../src/lessons/tarot/learning";
import { tarotPlayOptions } from "../../src/domain/tarotRules";
import { tarotCardLabel } from "../../src/presentation/tarotCardArt";

test("French Tarot teaches, checks and reviews legal trumping", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/?preview=tarot");
  await page.getByRole("button", { name: "Open French Tarot", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Play", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /Game rules/ })).toBeVisible();
  await page.locator('[data-skill="tarot-follow-or-trump"] .lesson-topic').click();
  await expect(page.getByRole("heading", { name: "Follow suit first" })).toBeVisible();
  await page.getByRole("button", { name: "See example", exact: true }).click();
  await expect(page.getByLabel("French Tarot worked trick", { exact: true }).getByRole("img")).toHaveCount(4);
  await page.getByRole("button", { name: "Try cards", exact: true }).click();

  const board = page.getByLabel("French Tarot trick", { exact: true });
  const hand = page.getByLabel("Your Tarot hand", { exact: true });
  const check = page.getByRole("button", { name: "Check answer", exact: true });
  const next = page.getByRole("button", { name: "Next decision", exact: true });
  const feedback = page.getByLabel("Turn guidance", { exact: true });
  async function choose(name: string) {
    await hand.getByRole("button", { name, exact: true }).click();
    await check.click();
  }

  await expect(check).toBeDisabled();
  await expect(check).toBeInViewport({ ratio: 1 });
  const boardHeight = (await board.boundingBox())!.height;
  await choose("Trump 11");
  await expect(board.getByRole("img", { name: "Trump 11" })).toBeVisible();
  await expect(feedback).toContainText("You win the trick.");
  expect((await board.boundingBox())!.height).toBeCloseTo(boardHeight, 0);
  await next.click();
  await expect.poll(() => page.locator("img").evaluateAll(imgs => imgs.every(img => img.complete && img.naturalWidth > 0))).toBe(true);
  await page.screenshot({ path: info.outputPath("tarot-overtrump.png") });
  await choose("Trump 6");
  await expect(board.getByRole("img")).toHaveCount(3);
  await expect(feedback).toContainText("even though West is a teammate");
  await expect(feedback).toContainText("Illegal");
  await page.getByRole("button", { name: "Try another example", exact: true }).click();
  await choose("Trump 19");
  await next.click();
  await choose("Trump 3");
  await expect(feedback).toContainText("North wins with trump 14.");
  await page.getByRole("button", { name: "Finish topic", exact: true }).click();
  await expect(page.getByRole("button", { name: "Try again", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Go to Play", exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1") ?? "{}")["tarot-follow-or-trump"])).toBe(true);
  expect(errors).toEqual([]);
});

test("a new player can follow French Tarot from reading the cards to scoring a deal", async ({ page }, info) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/?preview=tarot");
  await page.getByRole("button", { name: "Open French Tarot", exact: true }).click();
  const steps = tarotDef.learnSteps;
  await page.locator(`[data-skill="${steps[0].id}"] .lesson-topic`).click();
  for (const [index, step] of steps.entries()) {
    const lesson = tarotLesson(step.action)!;
    await expect(page.getByRole("heading", { name: lesson.course.concept.heading, exact: true })).toBeVisible();
    await page.getByRole("button", { name: "See example", exact: true }).click();
    await expect(page.getByRole("heading", { name: lesson.course.example.heading, exact: true })).toBeVisible();
    if (step.action === "deck") {
      const art = page.getByLabel(lesson.course.example.ariaLabel, { exact: true }).getByRole("img");
      await expect(art).toHaveCount(3);
      await expect.poll(() => art.evaluateAll(nodes => nodes.every(img => img instanceof HTMLImageElement && img.naturalWidth > 0))).toBe(true);
      await page.screenshot({ path: info.outputPath("tarot-deck-example.png") });
    }
    await page.getByRole("button", { name: "Try cards", exact: true }).click();
    for (const [i, decision] of lesson.decisions.entries()) {
      const check = page.getByRole("button", { name: "Check answer", exact: true });
      await expect(check).toBeInViewport({ ratio: 1 });
      const answer = decision.kind === "question" ? decision.correct : tarotCardLabel(decision.kind === "identify"
        ? decision.cards.find(card => card.id === decision.correct)!
        : decision.hand.find(card => tarotPlayOptions(decision.hand, decision.trick).legalCardIds.includes(card.id))!);
      const group = page.getByLabel(decision.kind === "question" ? "Answer choices" : decision.kind === "identify" ? "Card choices" : "Your Tarot hand", { exact: true });
      await group.getByRole("button", { name: answer, exact: true }).click();
      await check.click();
      await expect(page.getByLabel("Turn guidance", { exact: true })).toContainText("Good");
      await page.getByRole("button", { name: i === lesson.decisions.length - 1 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    if (index < steps.length - 1) await page.getByRole("button", { name: "Next lesson", exact: true }).click();
  }
  await expect(page.getByText("French Tarot learning path complete.")).toBeVisible();
  const progress = await page.evaluate(() => JSON.parse(localStorage.getItem("barbu.courseProgress.v1") ?? "{}"));
  for (const step of steps) expect(progress[step.id]).toBe(true);
  expect(errors).toEqual([]);
});
