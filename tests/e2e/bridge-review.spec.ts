import { expect, test, type Page } from "@playwright/test";
import { bridgeDefinitionFor } from "../../src/games/bridge";
import { bridgeChoiceReviewStep, bridgeReviewAdapterFor } from "../../src/lessons/bridge/review";
import { bridgeChoiceSteps } from "../../src/lessons/bridge/learning";
import { planLearningReview, type ReviewDecision } from "../../src/domain/learningReview";
import { drillDecision } from "../../src/lessons/drillDecision";
import { createBridgeSession } from "../../src/domain/bridgeSession";
import { bridgeSaveKey, saveBridgeSession } from "../../src/persistence/bridgeSave";
import type { LearningEvidence } from "../../src/domain/learningEvidence";
import type { BridgeBiddingSystemId } from "../../src/domain/bridgeSystems";

const evidenceKey = "barbu.learningEvidence.v1", progressKey = "barbu.courseProgress.v1", systemKey = "barbu.bridgeBiddingSystem.v1";
const weak = { attempts: 2, correct: 1, total: 3 };
async function seed(page: Page, system: BridgeBiddingSystemId, evidence: LearningEvidence, completed = Object.keys(evidence)) {
  const saved = JSON.stringify(saveBridgeSession(createBridgeSession(8), "2026-11-28T12:00:00Z"));
  await page.addInitScript(({ system, evidence, completed, saved, evidenceKey, progressKey, systemKey, saveKey }) => {
    if (localStorage.getItem("bridge-review-test")) return;
    localStorage.setItem("bridge-review-test", "1");
    localStorage.setItem(systemKey, JSON.stringify(system));
    localStorage.setItem(evidenceKey, JSON.stringify({ version: 1, skills: evidence }));
    localStorage.setItem(progressKey, JSON.stringify(Object.fromEntries(completed.map(id => [id, true]))));
    localStorage.setItem(saveKey, saved);
  }, { system, evidence, completed, saved, evidenceKey, progressKey, systemKey, saveKey: bridgeSaveKey });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Bridge", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
}
async function stored(page: Page) {
  return page.evaluate(({ evidenceKey, progressKey, saveKey }) => ({
    evidence: JSON.parse(localStorage.getItem(evidenceKey)!).skills, progress: localStorage.getItem(progressKey),
    saved: localStorage.getItem(saveKey), history: localStorage.getItem("barbu.playHistory.v1")
  }), { evidenceKey, progressKey, saveKey: bridgeSaveKey });
}
function planFor(system: BridgeBiddingSystemId, evidence: LearningEvidence) {
  const adapter = bridgeReviewAdapterFor(system);
  return planLearningReview(bridgeDefinitionFor(system).learnSteps.map(step => ({ ...step, positions: adapter.positions[step.action] })), evidence,
    Object.fromEntries(Object.keys(evidence).map(id => [id, true])));
}
async function answer(page: Page, system: BridgeBiddingSystemId, decision: ReviewDecision, good = true) {
  const exercise = bridgeReviewAdapterFor(system).load(decision, 0);
  if ("trick" in exercise) {
    const card = exercise.trick.hand.find(card => drillDecision(exercise, card).result.clean === good)!;
    await page.getByLabel(exercise.handLabel!, { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
  } else {
    const step = bridgeChoiceReviewStep(decision.action, decision.position, system);
    if (step.hand.length) {
      const images = page.getByLabel("Your Bridge bidding practice hand").locator("img");
      await expect(images).toHaveCount(13);
      await expect.poll(() => images.evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    }
    const option = step.options.find(option => (option.id === step.correct) === good)!;
    await page.getByLabel(decision.action === "contracts" ? "Trick targets" : "Bridge bidding choices").getByRole("button", { name: option.label, exact: true }).click();
  }
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  await expect(page.locator(".outcome")).toHaveText(good ? "Good" : /Risky|Illegal/);
  await expect(page.getByRole("button", { name: "Try another example", exact: true })).toHaveCount(0);
}
async function next(page: Page, last: boolean) {
  const button = page.getByRole("button", { name: last ? "Finish review" : "Next decision", exact: true });
  await expect(button).toBeInViewport({ ratio: 1 });
  await button.click();
}

for (const [system, width, height] of [["standard-american", 320, 568], ["acol-foundation", 360, 740], ["barbu-natural", 820, 1180]] as const) {
  test(`Bridge ${system} mixed review fits ${width}px and preserves saved agreements`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    const biddingId = bridgeDefinitionFor(system).learnSteps.find(step => step.action === "bidding")!.id;
    const evidence = { [biddingId]: weak, "bridge-dummy": weak, "whist-object": weak };
    await seed(page, system, evidence);
    const before = await stored(page), plan = planFor(system, evidence);
    await expect(page.getByRole("button", { name: "Continue lesson", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of plan.entries()) {
      await expect(page.locator(".contract-status")).toContainText(`${index + 1} of 5`);
      await expect(page.getByText("Worked example", { exact: true })).toHaveCount(0);
      const region = page.locator(decision.action === "dummy" ? ".play-board-region" : ".choice-context");
      const beforeBoard = (await region.boundingBox())!;
      if (decision.action === "dummy" && decision.position === 0) {
        await expect(page.getByLabel("South declarer", { exact: true }).getByRole("button")).toHaveCount(0);
        await expect(page.getByLabel("Drill card table")).toContainText("West");
        await expect(page.getByLabel("Drill card table")).not.toContainText("Left");
      }
      await answer(page, system, decision, index !== 0);
      const afterBoard = (await region.boundingBox())!;
      expect(Math.abs(afterBoard.height - beforeBoard.height)).toBeLessThanOrEqual(1);
      expect(Math.abs(afterBoard.y - beforeBoard.y)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (index < 2) await page.screenshot({ path: info.outputPath(`bridge-review-${decision.action}.png`) });
      await next(page, index === plan.length - 1);
    }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    const after = await stored(page);
    expect(after.progress).toBe(before.progress);
    expect(after.saved).toBe(before.saved);
    expect(after.history).toBe(before.history);
    expect(after.evidence["whist-object"]).toEqual(weak);
    expect(after.evidence["bridge-dummy"]).toEqual({ ...weak, review: { attempts: 1, correct: 2, total: 3, nextPosition: 3 } });
    expect(after.evidence[biddingId].review).toMatchObject({ correct: 2, total: 2 });
    await page.getByText("Review decisions", { exact: true }).click();
    await page.locator(".decision-review summary").first().click();
    await expect(page.getByText("West (led)", { exact: true }).first()).toBeVisible();
    await page.screenshot({ path: info.outputPath("bridge-review-result.png"), fullPage: true });
    await page.getByRole("button", { name: "More review", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("1 of 3");
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    expect(await stored(page)).toEqual(after);
    expect(errors).toEqual([]);
  });
}

test("Bridge convention review is system-scoped, survives reload and resets only the active path", async ({ page }) => {
  const evidence = { "bridge-american-transfers": weak, "bridge-acol-stayman": weak, "whist-object": weak };
  await seed(page, "standard-american", evidence, [
    ...bridgeDefinitionFor("standard-american").learnSteps.map(step => step.id), "bridge-acol-stayman", "whist-object"
  ]);
  const before = await stored(page);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  await answer(page, "standard-american", planFor("standard-american", evidence)[0]);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  expect(await stored(page)).toEqual(before);
  await page.getByRole("button", { name: "Acol Foundation", exact: true }).click();
  await expect(page.getByLabel("Personalised review")).toContainText("Find a major with Stayman");
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  for (const [index, decision] of planFor("acol-foundation", evidence).entries()) {
    await answer(page, "acol-foundation", decision);
    await next(page, index === 2);
  }
  await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Standard American Foundation", exact: true }).click();
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  for (const [index, decision] of planFor("standard-american", evidence).entries()) {
    await answer(page, "standard-american", decision);
    await next(page, index === 2);
  }
  await page.reload();
  await page.getByRole("button", { name: "Open Bridge", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Reset lessons", exact: true }).click();
  const after = await stored(page);
  expect(after.evidence["bridge-american-transfers"]).toBeUndefined();
  expect(after.evidence["bridge-acol-stayman"].review).toMatchObject({ correct: 3, total: 3 });
  expect(after.evidence["whist-object"]).toEqual(weak);
  expect(after.saved).toBe(before.saved);
  expect(after.history).toBe(before.history);
});

for (const id of ["bridge-declarer", "bridge-defense"]) {
  test(`${id} review preserves plans without fictitious replies`, async ({ page }) => {
    const evidence = { [id]: weak };
    await seed(page, "standard-american", evidence, ["bridge-declarer", "bridge-defense"]);
    const before = await stored(page);
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of planFor("standard-american", evidence).entries()) {
      const step = bridgeReviewAdapterFor("standard-american").load(decision, 0);
      await answer(page, "standard-american", decision);
      if ("trick" in step && step.choiceMode === "select") await expect(page.getByLabel("Drill card table").locator("img")).toHaveCount(0);
      await next(page, index === 2);
    }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    expect((await stored(page)).saved).toBe(before.saved);
    await page.getByRole("button", { name: "Go to Play", exact: true }).click();
    await expect(page.getByRole("button", { name: "Continue Bridge", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Make call", exact: true })).toHaveCount(0);
  });
}

test("a missed normal Bridge contract lesson offers review; legacy completions alone do not", async ({ page }) => {
  await seed(page, "standard-american", {}, ["bridge-contracts"]);
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
  await page.locator('[data-skill="bridge-contracts"] .lesson-topic').click();
  await page.getByRole("button", { name: "See example", exact: true }).click();
  await page.getByRole("button", { name: "Try cards", exact: true }).click();
  const steps = bridgeChoiceSteps("contracts", "standard-american");
  for (let index = 0; index < steps.length; index++) {
    const step = steps[index], option = step.options.find(option => (option.id === step.correct) === (index !== 0))!;
    await page.getByLabel("Trick targets").getByRole("button", { name: option.label, exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await page.getByRole("button", { name: index === 0 ? "Try another example" : index === steps.length - 1 ? "Finish topic" : "Next decision", exact: true }).click();
    if (index === 0) steps.splice(1, 0, step.followUp!);
  }
  await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toBeVisible();
});
