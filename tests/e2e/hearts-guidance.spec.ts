import { expect, test, type Page } from "@playwright/test";
import { startGuidedHand } from "../fixtures/startGuidedHand";
import { createHeartsSession, transitionHeartsSession } from "../../src/domain/heartsSession";
import { heartsSaveKey, saveHeartsSession } from "../../src/persistence/heartsSave";
import { createHeartsGuidedSession, transitionHeartsGuidedSession } from "../../src/domain/heartsGuidedSession";
import { heartsAvoidanceExample } from "../../src/domain/heartsLearning";
import { heartsCompletedDecisions } from "../../src/domain/heartsDecisionReview";
import { heartsHandRecommendation } from "../../src/features/hearts/heartsGuidance";
import { heartsDef } from "../../src/games/hearts";

for (const size of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`Hearts guidance responds to selections and opens its recommended lesson at ${size.width}px`, async ({ page }, info) => {
    test.setTimeout(60_000);
    await page.setViewportSize(size);
    const saved = JSON.stringify(saveHeartsSession(createHeartsSession(9), "2026-11-28"));
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(({ key, saved }) => {
      localStorage.setItem(key, saved);
      localStorage.setItem("barbu.practiceSeed.v1", "1");
    }, { key: heartsSaveKey, saved });
    await page.goto("/");
    await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    const evidenceBefore = await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"));
    const progressBefore = await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"));
    await startGuidedHand(page);
    const guidance = page.getByRole("region", { name: "Turn guidance", exact: true });
    const passing = page.getByLabel("Your Hearts passing hand", { exact: true });
    const passBox = (await passing.boundingBox())!;
    const originalCopy = await guidance.textContent();
    for (let index = 0; index < 3; index++) await passing.getByRole("button").nth(index).click();
    await expect(guidance).toContainText("Passing:");
    expect(await guidance.textContent()).not.toBe(originalCopy);
    expect(Math.abs((await passing.boundingBox())!.y - passBox.y)).toBeLessThanOrEqual(1);
    await expect(page.getByRole("button", { name: "Pass cards", exact: true })).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath("guided-pass-plan.png") });
    await page.getByRole("button", { name: "Pass cards", exact: true }).click();
    const board = page.locator(".play-board-region");
    const bounds = (await board.boundingBox())!;
    for (let trick = 0; trick < 13; trick++) {
      const hand = page.getByLabel("Your Hearts hand", { exact: true });
      const card = hand.locator(".legal").first();
      const selectedName = (await card.getAttribute("aria-label"))!;
      await card.click();
      await expect(guidance.locator(".explanation")).toContainText(selectedName.replace(" C", "♣").replace(" D", "♦").replace(" H", "♥").replace(" S", "♠"));
      const selectedBounds = (await board.boundingBox())!;
      expect(Math.abs(selectedBounds.height - bounds.height)).toBeLessThanOrEqual(1);
      expect(Math.abs(selectedBounds.y - bounds.y)).toBeLessThanOrEqual(1);
      await expect(page.getByRole("button", { name: "Play card", exact: true })).toBeInViewport({ ratio: 1 });
      if (trick === 6) await page.screenshot({ path: info.outputPath("guided-selected-card.png") });
      await page.getByRole("button", { name: "Play card", exact: true }).click();
      if (trick < 12) {
        await expect(guidance).toContainText(/points|point/);
        await page.getByRole("button", { name: "Next trick", exact: true }).click();
      }
    }
    const recommendation = page.getByRole("region", { name: "Suggested next lesson", exact: true });
    await expect(recommendation).toContainText("From this hand");
    const lesson = recommendation.getByRole("button");
    const lessonTitle = (await lesson.textContent())!.replace("Practise ", "");
    expect(await page.evaluate(key => localStorage.getItem(key), heartsSaveKey)).toBe(saved);
    expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBe(evidenceBefore);
    expect(await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"))).toBe(progressBefore);
    await lesson.scrollIntoViewIfNeeded();
    await expect(lesson).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath("guided-next-lesson.png") });
    await lesson.click();
    const miniHand = heartsDef.learnSteps.some(step => step.title === lessonTitle && step.kind === "mini-hand");
    await expect(page.locator(".contract-status")).toContainText(miniHand ? "Trick" : "Decision");
    await expect(page.getByRole("button", { name: miniHand ? "Play card" : "Check answer", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await expect(page.getByRole("region", { name: "Choose a topic", exact: true }).getByText(lessonTitle, { exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "From your guided hand", exact: true })).toHaveCount(0);
    expect(await page.evaluate(key => localStorage.getItem(key), heartsSaveKey)).toBe(saved);
    expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBe(evidenceBefore);
    expect(await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"))).toBe(progressBefore);
    expect(errors).toEqual([]);
  });
}

async function playSeededGuidedHand(page: Page, seed: number, playAvoidablePenalty = false) {
  const saved = JSON.stringify(saveHeartsSession(createHeartsSession(9), "2026-11-30"));
  await page.addInitScript(({ key, saved, seed }) => {
    localStorage.setItem(key, saved);
    localStorage.setItem("barbu.practiceSeed.v1", String(seed));
  }, { key: heartsSaveKey, saved, seed });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await startGuidedHand(page);
  let state = createHeartsGuidedSession(seed);
  for (const card of state.session.fullHand.playerHand.slice(0, 3)) {
    await page.getByLabel("Your Hearts passing hand", { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
    state = transitionHeartsGuidedSession(state, { type: "select-pass", cardId: card.id });
  }
  await page.getByRole("button", { name: "Pass cards", exact: true }).click();
  state = transitionHeartsGuidedSession(state, { type: "pass" });
  for (let i = 0; i < 13; i++) {
    const hand = state.session.fullHand;
    const example = playAvoidablePenalty ? hand.legalCardIds.find(id => heartsAvoidanceExample(hand, id)) : undefined;
    const cardId = example ?? hand.legalCardIds[0];
    const card = hand.playerHand.find(card => card.id === cardId)!;
    await page.getByLabel("Your Hearts hand", { exact: true }).getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
    await page.getByRole("button", { name: "Play card", exact: true }).click();
    state = transitionHeartsGuidedSession(state, { type: "play-card", cardId });
    if (i < 12) {
      await page.getByRole("button", { name: "Next trick", exact: true }).click();
      state = transitionHeartsGuidedSession(state, { type: "next-trick" });
    }
  }
  return saved;
}

for (const route of ["recap", "Learn"] as const) {
  test(`a clear guided Hearts comparison opens the relevant practice from ${route}`, async ({ page }, info) => {
    await page.setViewportSize(route === "Learn" ? { width: 320, height: 568 } : { width: 360, height: 740 });
    const saved = await playSeededGuidedHand(page, 23, true);
    const recap = page.getByRole("region", { name: "Suggested next lesson", exact: true });
    await expect(recap).toContainText("On trick 11, J♥ took 4 points. Playing 5♥ instead would have lost the trick.");
    await expect(recap.getByRole("button")).toBeInViewport({ ratio: 1 });
    if (route === "Learn") {
      await page.getByRole("button", { name: "Back to table", exact: true }).click();
      await page.getByRole("tab", { name: "Learn", exact: true }).click();
    }
    const section = route === "Learn" ? page.getByRole("region", { name: "From your guided hand", exact: true }) : recap;
    const practice = section.getByRole("button", { name: "Try a fresh trick", exact: true });
    await practice.scrollIntoViewIfNeeded();
    await expect(practice).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath("guided-practice-link.png") });
    await practice.click();
    await expect(page.getByRole("heading", { name: "Avoid hearts", exact: true, level: 1 })).toBeVisible();
    await expect(page.locator(".contract-status")).toContainText("Decision 1 of 1");
    await expect(page.getByText("You play last. Follow suit without taking the points.", { exact: true })).toBeVisible();
    const drill = page.getByLabel("Your drill hand", { exact: true });
    await expect(drill.getByRole("button", { name: "J H", exact: true })).toHaveCount(0);
    await drill.getByRole("button", { name: route === "recap" ? "4 D" : "K D", exact: true }).click();
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await expect(page.getByText(route === "recap" ? "4♦ stays below J♦. North wins and takes 1 penalty point."
      : "K♦ is the highest card of the led suit. You win and take 1 penalty point.", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Finish topic", exact: true })).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath("guided-fresh-trick-feedback.png") });
    await page.getByRole("button", { name: "Finish topic", exact: true }).click();
    await expect(page.getByRole("heading", { name: "From your guided hand", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
    await expect(page.getByRole("region", { name: "From your guided hand", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Practise what you missed", exact: true })).toHaveCount(0);
    expect(await page.evaluate(key => localStorage.getItem(key), heartsSaveKey)).toBe(saved);
    expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"))).toBeNull();
  });
}

test("zero tricks and zero points lead to independent Hearts play, not the introductory exercise", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const saved = await playSeededGuidedHand(page, 235);
  await expect(page.getByText("You took no tricks and scored 0 penalty points.", { exact: false })).toBeVisible();
  await expect(page.getByRole("region", { name: "Hand achievements" }).getByRole("img", { name: "3 of 3 stars" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Match achievements" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "New milestone" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Suggested next lesson" })).toHaveCount(0);
  const play = page.getByRole("button", { name: "Play without guidance", exact: true });
  await expect(play).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: info.outputPath("guided-zero-tricks.png") });
  await play.click();
  await expect(page.getByRole("tab", { name: "Play", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "Continue Hearts", exact: true })).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), heartsSaveKey)).toBe(saved);
  expect(await page.evaluate(() => localStorage.getItem("barbu.matchRecords.hearts.v1"))).toBeNull();
});

for (const size of [{ width: 320, height: 568 }, { width: 820, height: 1180 }]) {
  test(`independent Hearts review preserves the finished match hand at ${size.width}px`, async ({ page }, info) => {
    await page.setViewportSize(size);
    let session = createHeartsSession(23);
    for (const card of session.fullHand.playerHand.slice(0, 3)) session = transitionHeartsSession(session, { type: "select-pass", cardId: card.id });
    session = transitionHeartsSession(session, { type: "pass" });
    while (session.fullHand.status !== "complete") {
      const hand = session.fullHand;
      const choice = hand.legalCardIds.find(id => heartsAvoidanceExample(hand, id)) ?? hand.legalCardIds[0];
      session = transitionHeartsSession(session, { type: "play-card", cardId: choice });
      session = transitionHeartsSession(session, { type: "next-trick" });
    }
    const suggestion = heartsHandRecommendation(session.fullHand.completedTricks, heartsCompletedDecisions(session))!;
    const lesson = heartsDef.learnSteps.find(step => step.action === suggestion.action)!;
    const saved = JSON.stringify(saveHeartsSession(session, "2026-12-02"));
    await page.addInitScript(({ key, saved }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, saved); }, { key: heartsSaveKey, saved });
    await page.goto("/");
    await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await page.getByRole("button", { name: "Continue Hearts", exact: true }).click();
    const before = await page.evaluate(key => localStorage.getItem(key), heartsSaveKey);
    const button = page.getByRole("button", { name: "Review your decisions", exact: true });
    const recap = page.getByRole("region", { name: "Your hand in review", exact: true });
    await expect(recap).toHaveCount(0);
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await button.click();
    await expect(page.getByRole("button", { name: "Hide decision review", exact: true })).toHaveAttribute("aria-expanded", "true");
    await expect(recap).toBeVisible();
    await expect(recap).toContainText("Q♠ (13)");
    await recap.locator("summary").first().click();
    await expect(recap.locator("details[open] img")).toHaveCount(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath("hearts-independent-review.png"), fullPage: true, scale: "css" });
    await page.getByRole("button", { name: "Hide decision review", exact: true }).click();
    await expect(recap).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Suggested next lesson", exact: true })).toHaveCount(0);
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await button.click();
    await page.getByRole("button", { name: `Practise ${lesson.title}`, exact: true }).click();
    await expect(page.getByRole("button", { name: suggestion.action === "use-void" ? "Play card" : "Check answer", exact: true })).toBeVisible();
    expect(await page.evaluate(key => localStorage.getItem(key), heartsSaveKey)).toBe(before);
    expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"))).toBeNull();
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await page.getByRole("button", { name: "Continue Hearts", exact: true }).click();
    await expect(button).toBeVisible();
    await page.getByRole("button", { name: "Next hand", exact: true }).click();
    await expect(page.getByLabel("Your Hearts passing hand")).toBeVisible();
    await expect(button).toHaveCount(0);
    const next = JSON.parse((await page.evaluate(key => localStorage.getItem(key), heartsSaveKey))!);
    expect(next.results).toHaveLength(1);
  });
}

test("independent Hearts review remains useful without a lesson recommendation", async ({ page }) => {
  let session = createHeartsSession(235);
  for (const card of session.fullHand.playerHand.slice(0, 3)) session = transitionHeartsSession(session, { type: "select-pass", cardId: card.id });
  session = transitionHeartsSession(session, { type: "pass" });
  while (session.fullHand.status !== "complete") {
    session = transitionHeartsSession(session, { type: "play-card", cardId: session.fullHand.legalCardIds[0] });
    session = transitionHeartsSession(session, { type: "next-trick" });
  }
  expect(heartsHandRecommendation(session.fullHand.completedTricks, heartsCompletedDecisions(session))).toBeUndefined();
  await page.addInitScript(({ key, saved }) => localStorage.setItem(key, saved),
    { key: heartsSaveKey, saved: JSON.stringify(saveHeartsSession(session, "2026-12-02")) });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
  await page.getByRole("tab", { name: "Play", exact: true }).click();
  await page.getByRole("button", { name: "Continue Hearts", exact: true }).click();
  const before = await page.evaluate(key => localStorage.getItem(key), heartsSaveKey);
  const toggle = page.getByRole("button", { name: "Review your decisions", exact: true });
  const recap = page.getByRole("region", { name: "Your hand in review", exact: true });
  await toggle.click();
  await expect(recap).toBeVisible();
  const copy = await recap.textContent();
  await expect(page.getByRole("region", { name: "Suggested next lesson", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Hide decision review", exact: true }).click();
  await expect(recap).toHaveCount(0);
  await toggle.click();
  await expect(recap).toHaveText(copy!);
  expect(await page.evaluate(key => localStorage.getItem(key), heartsSaveKey)).toBe(before);
  expect(await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBeNull();
});
