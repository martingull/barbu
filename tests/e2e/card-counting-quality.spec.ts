import { expect, test } from "@playwright/test";
import { startMemoryHand, transitionMemoryHand, memoryHandQuestion, memoryCheckpointQuestion } from "../../src/domain/cardCountingSession";
import { scoreSeatLabel } from "../../src/presentation/scorePresentation";
import { memoryAnswerLabel } from "../../src/features/card-counting/countingPresentation";

function voidCheckpointSeed(wantsPair: boolean) {
  for (let seed = 1; seed < 64; seed++) {
    let state = startMemoryHand("whist-memory", seed);
    for (let trick = 0; trick < 11; trick++) {
      state = transitionMemoryHand(state, { type: "play-card", cardId: state.fullHand.legalCardIds[0] });
      if (memoryCheckpointQuestion(state)) state = transitionMemoryHand(state, { type: "next" });
      for (let question = memoryHandQuestion(state); question; question = memoryHandQuestion(state)) {
        if (question.kind === "void_spotter" && (wantsPair ? state.application && question.answers.length < 3 : question.answers.length > 1)) return seed;
        state = transitionMemoryHand(transitionMemoryHand(transitionMemoryHand(state, { type: "answer", answer: question.answer }), { type: "check" }), { type: "next" });
      }
      state = transitionMemoryHand(state, { type: "next" });
    }
  }
  throw Error("Expected a real void checkpoint with the requested choices.");
}

test("Whist memory accepts a different correct void seat and highlights all valid answers", async ({ page }, info) => {
  const seed = voidCheckpointSeed(false);
  await page.addInitScript(seed => localStorage.setItem("barbu.practiceSeed.v1", String(seed)), seed);
  await page.goto("/");
  await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
  await page.getByLabel("Card Counting I exercises").getByRole("button", { name: /^Whist: Trumps and voids/ }).click();
  let state = startMemoryHand("whist-memory", seed);
  for (let trick = 0; trick < 11; trick++) {
    const id = state.fullHand.legalCardIds[0];
    await page.getByLabel("Your Whist hand", { exact: true }).getByRole("button", { name: `${id.slice(0, -1)} ${id.at(-1)}`, exact: true }).click();
    await page.getByRole("button", { name: "Play card", exact: true }).click();
    state = transitionMemoryHand(state, { type: "play-card", cardId: id });
    if (memoryCheckpointQuestion(state)) {
      await expect(page.getByLabel("Whist hand table").locator(".table-card")).toHaveCount(4);
      await expect(page.getByLabel("Memory question")).toHaveCount(0);
      await page.getByRole("button", { name: "Answer memory", exact: true }).click();
      state = transitionMemoryHand(state, { type: "next" });
    }
    for (let question = memoryHandQuestion(state); question; question = memoryHandQuestion(state)) {
      const alternative = question.kind === "void_spotter" ? question.answers.find(answer => answer !== question.answer) : undefined;
      const answer = alternative ?? question.answer;
      const label = typeof answer === "boolean" ? answer ? "Yes" : "No" : typeof answer === "number" ? String(answer) : scoreSeatLabel(answer);
      await page.getByRole("button", { name: label, exact: true }).click();
      await page.getByRole("button", { name: question.kind === "void_application" ? "Check decision" : "Check memory", exact: true }).click();
      state = transitionMemoryHand(transitionMemoryHand(state, { type: "answer", answer }), { type: "check" });
      await expect(page.locator(".memory-prompt .outcome")).toContainText("Correct.");
      if (alternative && question.kind === "void_spotter") {
        for (const seat of question.answers) await expect(page.getByLabel("Void spotter options").getByRole("button", { name: scoreSeatLabel(seat), exact: true })).toHaveClass(/correct/);
        await expect(page.locator(".memory-prompt .wrong")).toHaveCount(0);
        await expect(page.getByLabel(/^Evidence of voids in/)).toContainText("off suit");
        await expect(page.getByLabel("Whist hand score")).toContainText(`${state.clean} / ${state.attempts}`);
        await page.screenshot({ path: info.outputPath("all-valid-void-answers.png"), scale: "css" });
        return;
      }
      if (!state.application || state.applying) break;
      await page.getByRole("button", { name: "Use the clue", exact: true }).click();
      state = transitionMemoryHand(state, { type: "next" });
    }
    await page.getByRole("button", { name: "Next trick", exact: true }).click();
    state = transitionMemoryHand(state, { type: "next" });
  }
  throw Error("The multi-seat checkpoint was not reached.");
});

for (const viewport of [{ width: 320, height: 568 }, { width: 820, height: 1180 }]) {
  test(`Whist tracks a winner through three checks and links to the technique at ${viewport.width}px`, async ({ page }, info) => {
    const seed = 3;
    await page.setViewportSize(viewport);
    await page.addInitScript(seed => localStorage.setItem("barbu.practiceSeed.v1", String(seed)), seed);
    await page.goto("/");
    await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
    await page.getByRole("button", { name: /^Whist: Track a winner/ }).click();
    const prompt = page.getByLabel("Memory question");
    let state = startMemoryHand("high-card-memory", seed);
    await expect(page.getByLabel("Whist hand decision")).toContainText(/Track (clubs|diamonds|hearts|spades)/i);
    for (let trick = 1; trick <= 13; trick++) {
      const id = state.fullHand.legalCardIds[0];
      await page.getByLabel("Your Whist hand", { exact: true }).getByRole("button", { name: `${id.slice(0, -1)} ${id.at(-1)}`, exact: true }).click();
      await page.getByRole("button", { name: "Play card", exact: true }).click();
      state = transitionMemoryHand(state, { type: "play-card", cardId: id });
      const question = memoryCheckpointQuestion(state);
      if (question) {
        await expect(page.getByLabel("Whist hand table").locator(".table-card")).toHaveCount(4);
        await page.getByRole("button", { name: "Answer memory", exact: true }).click();
        state = transitionMemoryHand(state, { type: "next" });
        const track = question.kind === "winner_track";
        await expect(prompt.getByRole("heading")).toHaveText(trick === 3 ? "Notice a high card"
          : trick === 7 ? "Find the highest card left" : "Could a higher card beat yours?");
        await expect(page.getByLabel("Whist hand table")).toHaveCount(0);
        await expect(prompt.locator(".memory-review")).toHaveCount(0);
        const answer = track ? question.options.find(option => option !== question.answer)! : question.answer;
        await prompt.getByRole("button", { name: memoryAnswerLabel(answer, question), exact: true }).click();
        await page.getByRole("button", { name: "Check memory", exact: true }).click();
        await expect(prompt.getByRole("button", { name: memoryAnswerLabel(question.answer, question), exact: true })).toHaveClass(/correct/);
        await expect(page.getByRole("button", { name: "Next trick", exact: true })).toBeInViewport();
        if (track) await page.screenshot({ path: info.outputPath("whist-highest-card-left.png"), scale: "css" });
        state = transitionMemoryHand(transitionMemoryHand(state, { type: "answer", answer }), { type: "check" });
      }
      if (trick < 13) await page.getByRole("button", { name: "Next trick", exact: true }).click();
      state = transitionMemoryHand(state, { type: "next" });
    }
    await expect(page.getByLabel("Whist: Track a winner intermission")).toContainText("2 of 3");
    await page.getByRole("button", { name: "Revisit Highest card left", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Highest card", exact: true })).toBeVisible();
  });

  test(`Whist applies a void clue and offers the matching technique at ${viewport.width}px`, async ({ page }, info) => {
    const seed = voidCheckpointSeed(true);
    await page.setViewportSize(viewport);
    await page.addInitScript(seed => localStorage.setItem("barbu.practiceSeed.v1", String(seed)), seed);
    await page.goto("/");
    await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
    await page.getByRole("button", { name: /^Whist: Trumps and voids/ }).click();
    let state = startMemoryHand("whist-memory", seed);
    let applied = false;
    for (let trick = 0; trick < 13; trick++) {
      const id = state.fullHand.legalCardIds[0];
      await page.getByLabel("Your Whist hand", { exact: true }).getByRole("button", { name: `${id.slice(0, -1)} ${id.at(-1)}`, exact: true }).click();
      await page.getByRole("button", { name: "Play card", exact: true }).click();
      state = transitionMemoryHand(state, { type: "play-card", cardId: id });
      if (memoryCheckpointQuestion(state)) {
        await page.getByRole("button", { name: "Answer memory", exact: true }).click();
        state = transitionMemoryHand(state, { type: "next" });
      }
      for (let question = memoryHandQuestion(state); question; question = memoryHandQuestion(state)) {
        const use = question.kind === "void_application";
        const answer = question.kind === "void_spotter" && state.application
          ? (["Left", "Right", "Tutor"] as const).find(seat => !question.answers.includes(seat)) ?? question.answer : question.answer;
        const label = typeof answer === "boolean" ? answer ? "Yes" : "No" : typeof answer === "number" ? String(answer) : scoreSeatLabel(answer);
        if (use) {
          expect(applied).toBe(false);
          await expect(page.getByRole("heading", { name: "Is the lead safe from a trump?" })).toBeVisible();
          await expect(page.getByLabel("Memory question")).toContainText(scoreSeatLabel(question.opponent));
          await expect(page.getByLabel("Whist hand table")).toHaveCount(0);
          applied = true;
        }
        await page.getByLabel("Memory question").getByRole("button", { name: label, exact: true }).click();
        await page.getByRole("button", { name: use ? "Check decision" : "Check memory", exact: true }).click();
        state = transitionMemoryHand(transitionMemoryHand(state, { type: "answer", answer }), { type: "check" });
        if (use) {
          await expect(page.locator(".memory-prompt .outcome")).toContainText("Correct.");
          await expect(page.getByLabel("The off-suit clue")).toContainText("off suit");
          await expect(page.getByLabel("The off-suit clue")).toContainText("led");
          await expect(page.getByRole("button", { name: "Next trick", exact: true })).toBeInViewport();
          await page.screenshot({ path: info.outputPath("whist-use-the-clue.png"), scale: "css" });
        }
        if (!state.application || state.applying) break;
        await page.getByRole("button", { name: "Use the clue", exact: true }).click();
        state = transitionMemoryHand(state, { type: "next" });
      }
      if (trick < 12) await page.getByRole("button", { name: "Next trick", exact: true }).click();
      state = transitionMemoryHand(state, { type: "next" });
    }
    expect(applied).toBe(true);
    await expect(page.getByLabel("Whist: Trumps and voids intermission")).toContainText("2 of 3");
    await page.getByRole("button", { name: "Revisit Spot a void", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Find voids", exact: true })).toBeVisible();
  });
}
