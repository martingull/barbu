import { expect, test, type Page } from "@playwright/test";
import { barbuDef } from "../../src/games/barbu";
import { barbuReviewAdapter } from "../../src/lessons/barbu/review";
import { planLearningReview, type ReviewDecision } from "../../src/domain/learningReview";
import { drillDecision, drillOutcomeLabels } from "../../src/lessons/drillDecision";
import { createBarbuSession, transitionBarbuSession } from "../../src/domain/barbuSession";
import { barbuSaveKey, saveBarbuSession } from "../../src/persistence/barbuSave";
import { createBridgeSession } from "../../src/domain/bridgeSession";
import { bridgeSaveKey, saveBridgeSession } from "../../src/persistence/bridgeSave";
import type { LearningEvidence } from "../../src/domain/learningEvidence";

const evidenceKey = "barbu.learningEvidence.v1", progressKey = "barbu.courseProgress.v1", historyKey = "barbu.playHistory.v1";
const memoryKey = "barbu.drillPatternMemory.v1", weak = { attempts: 2, correct: 1, total: 3 };
async function seed(page: Page, evidence: LearningEvidence, completed = Object.keys(evidence)) {
  const saves = {
    [barbuSaveKey]: saveBarbuSession(transitionBarbuSession(createBarbuSession(31), { type: "start-hand" }), "2026-11-28"),
    [bridgeSaveKey]: saveBridgeSession(createBridgeSession(8), "2026-11-28")
  };
  await page.addInitScript(({ evidence, completed, saves, evidenceKey, progressKey, memoryKey }) => {
    if (localStorage.getItem("barbu-review-test")) return;
    localStorage.setItem("barbu-review-test", "1");
    localStorage.setItem(evidenceKey, JSON.stringify({ version: 1, skills: evidence }));
    localStorage.setItem(progressKey, JSON.stringify(Object.fromEntries(completed.map(id => [id, true]))));
    localStorage.setItem(memoryKey, JSON.stringify(["existing-practice-pattern"]));
    for (const [key, value] of Object.entries(saves)) localStorage.setItem(key, JSON.stringify(value));
  }, { evidence, completed, saves, evidenceKey, progressKey, memoryKey });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Barbu", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
}
async function stored(page: Page) {
  return page.evaluate(({ evidenceKey, progressKey, historyKey, memoryKey, keys }) => ({
    evidence: JSON.parse(localStorage.getItem(evidenceKey)!).skills, progress: localStorage.getItem(progressKey),
    history: localStorage.getItem(historyKey), memory: localStorage.getItem(memoryKey), saves: keys.map(key => localStorage.getItem(key))
  }), { evidenceKey, progressKey, historyKey, memoryKey, keys: [barbuSaveKey, bridgeSaveKey] });
}
function planFor(evidence: LearningEvidence) {
  return planLearningReview(barbuDef.learnSteps.map(step => ({ ...step, action: step.exerciseAction ?? step.action,
    positions: barbuReviewAdapter.positions[step.exerciseAction ?? step.action] })), evidence,
  Object.fromEntries(Object.keys(evidence).map(id => [id, true])));
}
async function answer(page: Page, decision: ReviewDecision, good = true) {
  const step = barbuReviewAdapter.load(decision, 0);
  if (!("trick" in step)) throw Error("Expected a Barbu card review.");
  await expect(page.getByText("Worked example", { exact: true })).toHaveCount(0);
  await expect(page.locator(".explanation")).toHaveCount(0);
  const card = step.trick.hand.find(card => drillDecision(step, card).result.clean === good)!;
  await page.getByLabel("Your drill hand", { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  await expect(page.locator(".outcome")).toHaveText(drillOutcomeLabels[drillDecision(step, card).result.outcome]);
  if (step.breakdownByCard?.[card.id]) await expect(page.getByLabel("Decision explained", { exact: true })).toBeVisible();
  else await expect(page.locator(".explanation")).toContainText("That card leaves a gap");
  await expect(page.getByRole("button", { name: "Try another example", exact: true })).toHaveCount(0);
}
async function next(page: Page, last: boolean) {
  const button = page.getByRole("button", { name: last ? "Finish review" : "Next decision", exact: true });
  await expect(button).toBeInViewport({ ratio: 1 });
  await button.click();
}

for (const size of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`Barbu mixed review retains Domino lanes and forced-penalty grading at ${size.width}px`, async ({ page }, info) => {
    await page.setViewportSize(size);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    const evidence = { "contract-no-last-two": weak, "contract-domino": weak, "bridge-dummy": weak };
    await seed(page, evidence);
    const before = await stored(page), plan = planFor(evidence);
    await expect(page.getByRole("button", { name: "Continue lesson", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of plan.entries()) {
      await expect(page.locator(".contract-status")).toContainText(`${index + 1} of 5`);
      const board = (await page.locator(".play-board-region").boundingBox())!;
      if (decision.action === "domino") await expect(page.getByLabel("Domino drill layout")).toBeVisible();
      else await expect(page.getByLabel("Domino drill layout")).toHaveCount(0);
      await answer(page, decision, index !== 1);
      const after = (await page.locator(".play-board-region").boundingBox())!;
      expect(Math.abs(after.y - board.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(after.height - board.height)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect.poll(() => page.locator("img.card-face").evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
      await expect(page.getByRole("button", { name: "Next decision", exact: true }).or(page.getByRole("button", { name: "Finish review", exact: true }))).toBeInViewport({ ratio: 1 });
      if (index < 2) await page.screenshot({ path: info.outputPath(`barbu-review-${decision.action}.png`) });
      await next(page, index === plan.length - 1);
    }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    await expect(page.getByLabel("Learning summary")).toContainText("4 of 5 decisions matched");
    const after = await stored(page);
    expect(after).toMatchObject({ progress: before.progress, saves: before.saves, memory: before.memory, history: before.history });
    expect(after.evidence["contract-no-last-two"]).toEqual({ ...weak, review: { attempts: 1, correct: 3, total: 3, nextPosition: 3 } });
    expect(after.evidence["contract-domino"].review).toMatchObject({ correct: 1, total: 2 });
    expect(after.evidence["bridge-dummy"]).toEqual(weak);
    await page.getByText("Review decisions", { exact: true }).click();
    await page.locator(".decision-review summary").nth(2).click();
    await expect(page.locator(".decision-review").nth(2)).toContainText("20 penalty points for you");
    await page.screenshot({ path: info.outputPath("barbu-review-result.png"), fullPage: true });
    await page.getByRole("button", { name: "More review", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("1 of 3");
    await expect(page.getByLabel("Domino drill layout")).toBeVisible();
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    expect(await stored(page)).toEqual(after);
    expect(errors).toEqual([]);
  });
}

for (const topic of barbuDef.learnSteps.filter(step => barbuReviewAdapter.positions[step.exerciseAction ?? step.action])) {
  test(`${topic.title} review completes cleanly without awarding a new lesson attempt`, async ({ page }) => {
    const evidence = { [topic.id]: weak };
    await seed(page, evidence);
    const before = await stored(page);
    await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
    for (const [index, decision] of planFor(evidence).entries()) { await answer(page, decision); await next(page, index === 2); }
    await expect(page.getByRole("status")).toHaveText("Review complete.");
    await expect(page.getByLabel("Learning summary")).toContainText("3 of 3 decisions matched");
    await expect(page.getByRole("button", { name: "More review", exact: true })).toHaveCount(0);
    const after = await stored(page);
    expect(after).toMatchObject({ progress: before.progress, saves: before.saves, memory: before.memory, history: before.history });
    expect(after.evidence[topic.id]).toEqual({ ...weak, review: { attempts: 1, correct: 3, total: 3, nextPosition: 3 } });
    await page.getByRole("button", { name: "Go to Play", exact: true }).click();
    await expect(page.getByRole("button", { name: "Continue Play Barbu", exact: true })).toBeVisible();
  });
}

test("abandoned Barbu reviews write nothing; reload and reset retain the session and other games", async ({ page }) => {
  const evidence = { "contract-domino": weak, "bridge-dummy": weak };
  await seed(page, evidence, [...barbuDef.learnSteps.map(step => step.id), "bridge-dummy"]);
  const before = await stored(page);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  await answer(page, planFor(evidence)[0]);
  await next(page, false);
  await page.getByRole("button", { name: "Table", exact: true }).first().click();
  expect(await stored(page)).toEqual(before);
  await page.getByRole("button", { name: "Practise what you missed", exact: true }).click();
  for (const [index, decision] of planFor(evidence).entries()) { await answer(page, decision); await next(page, index === 2); }
  await page.reload();
  await page.getByRole("button", { name: "Open Barbu", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Reset lessons", exact: true }).click();
  const after = await stored(page);
  expect(after.evidence).toEqual({ "bridge-dummy": weak });
  expect(after).toMatchObject({ saves: before.saves, memory: before.memory, history: before.history });
});
