import { expect, test } from "@playwright/test";
import { startCountChallenge, startMemoryChallenge, startVoidChallenge, outstandingHigherCards, playedHigherCards, voidChoiceSeats, voidMemoryEvidence } from "../../src/domain/cardMemoryChallenge";
import { cardMemoryChallengeKey, countMemoryChallengeKey, voidMemoryChallengeKey } from "../../src/persistence/cardMemoryChallengeSave";
import { formatCardLabel } from "../../src/presentation/cardDisplay";
import { scoreSeatLabel } from "../../src/presentation/scorePresentation";
import { suitNames } from "../../src/features/card-counting/countingPresentation";

for (const viewport of [{ width: 320, height: 568 }, { width: 820, height: 1180 }]) {
  test(`Count trumps hides the groups and saves its own five-round score at ${viewport.width}px`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => { if (!localStorage.getItem("barbu.practiceSeed.v1")) localStorage.setItem("barbu.practiceSeed.v1", "37"); });
    await page.goto("/");
    await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
    const tile = page.getByRole("button", { name: /^Count trumps/ });
    await expect(tile).toContainText("5 rounds");
    await tile.click();
    await expect(page.getByRole("radio", { name: /Easy.*1 group/ })).toBeChecked();
    await page.getByRole("radio", { name: /Barbu.*3 groups/ }).check();
    await page.getByRole("button", { name: "Start challenge" }).click();
    const observation = page.getByLabel("Memory observation", { exact: true });
    const choices = page.getByRole("group", { name: "Possible counts" });
    const replay = page.getByRole("group", { name: "Replay count by group" });
    const challenge = startCountChallenge(37, "barbu");
    for (const [index, position] of challenge.positions.entries()) {
      const suit = suitNames[position.suit];
      await expect(page.getByText(`Count the ${suit}`, { exact: true })).toBeVisible();
      await expect(choices.getByRole("button").first()).toBeDisabled();
      for (const [group, cards] of position.groups.entries()) {
        await expect(observation.getByRole("heading", { name: `Group ${group + 1} of 3`, exact: true })).toBeVisible();
        await expect(observation.getByRole("img")).toHaveCount(4);
        for (const card of cards) await expect(observation.getByRole("img", { name: formatCardLabel(card), exact: true })).toBeVisible();
        await page.getByRole("button", { name: group === 2 ? "Choose total" : "Next group", exact: true }).click();
      }
      await expect(observation.getByRole("img")).toHaveCount(0);
      await expect(observation.locator(".card-back")).toHaveCount(4);
      await expect(page.getByText(`How many ${suit} did you see?`, { exact: true })).toBeVisible();
      await expect(replay).toHaveCount(0);
      const counts = position.groups.map(group => group.filter(card => card.suit === position.suit).length);
      const total = counts.reduce((sum, count) => sum + count, 0);
      const subtotals = counts.map((_, i) => counts.slice(0, i + 1).reduce((sum, count) => sum + count, 0));
      const earlierMatch = subtotals.slice(0, -1).reverse().find(value => value !== total && position.options.includes(value));
      const choice = index === 0 ? earlierMatch ?? position.options.find(value => value !== total)! : total;
      const before = (await choices.boundingBox())!;
      await choices.getByRole("button", { name: String(choice), exact: true }).click();
      await expect(choices.locator(".correct-choice")).toHaveText(String(total));
      await expect(page.getByText(`Running total: ${subtotals[0]}`, { exact: true })).toBeVisible();
      expect(Math.abs((await choices.boundingBox())!.y - before.y)).toBeLessThanOrEqual(2);
      await expect(observation.getByRole("heading", { name: "Replay: Group 1 of 3", exact: true })).toBeVisible();
      if (index === 0) {
        await page.screenshot({ path: info.outputPath("count-trumps-feedback.png"), scale: "css" });
        for (const [index, count] of counts.entries()) {
          const group = replay.getByRole("button", { name: `Review group ${index + 1}: ${subtotals[index]} total`, exact: true });
          await group.click();
          await expect(group).toHaveAttribute("aria-pressed", "true");
          await expect(observation.getByRole("heading", { name: `Replay: Group ${index + 1} of 3`, exact: true })).toBeVisible();
          await expect(observation.locator(".played-evidence")).toHaveCount(count);
          for (const card of position.groups[index]) await expect(observation.getByRole("img", { name: formatCardLabel(card), exact: true })).toBeVisible();
          await expect(page.getByText(`Running total: ${subtotals[index]}`, { exact: true })).toBeVisible();
        }
        if (earlierMatch !== undefined) {
          const group = subtotals.lastIndexOf(earlierMatch) + 1;
          await expect(page.getByText(`${earlierMatch} was the total ${group === 2 ? "before the last group" : `after group ${group}`}.`, { exact: true })).toBeVisible();
        }
        expect(await page.evaluate(key => localStorage.getItem(key), countMemoryChallengeKey)).toBeNull();
      }
      await expect(page.getByRole("button", { name: index === 4 ? "Results" : "Next round", exact: true })).toBeInViewport();
      await page.getByRole("button", { name: index === 4 ? "Results" : "Next round", exact: true }).click();
    }
    await expect(page.getByLabel("Memory challenge result")).toContainText("4 / 5");
    expect(await page.evaluate(keys => keys.map(key => JSON.parse(localStorage.getItem(key) ?? "null")),
      [countMemoryChallengeKey, cardMemoryChallengeKey, voidMemoryChallengeKey])).toEqual([{ barbu: { best: 4, rounds: 1, perfect: 0 } }, null, null]);
    await page.screenshot({ path: info.outputPath("count-trumps-result.png"), scale: "css" });
    await page.getByRole("button", { name: "Beat your 4/5", exact: true }).click();
    await expect(page.locator(".contract-status")).toContainText("0 / 5");
    const firstGroup = challenge.positions[0].groups[0].map(formatCardLabel);
    expect(await observation.getByRole("img").evaluateAll(images => images.map(image => image.getAttribute("alt")))).not.toEqual(firstGroup);
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await expect(tile).toContainText(/Best 4\/5.*Hard/);
    await page.reload();
    await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
    await expect(tile).toContainText(/Best 4\/5.*Hard/);
  });
}

for (const viewport of [{ width: 320, height: 568 }, { width: 393, height: 852 }, { width: 820, height: 1180 }]) {
  test(`Read the table hides cards, scores choices and retains records at ${viewport.width}px`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => { if (!localStorage.getItem("barbu.practiceSeed.v1")) localStorage.setItem("barbu.practiceSeed.v1", "37"); });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/");
    await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
    await page.getByRole("button", { name: /^Read the table/ }).click();
    await page.getByRole("radio", { name: /Barbu/ }).check();
    await page.screenshot({ path: info.outputPath("memory-challenge-setup.png"), scale: "css" });
    await page.getByRole("button", { name: "Start challenge" }).click();
    const challenge = startMemoryChallenge(37, "barbu");
    for (let i = 0; i < 5; i++) {
      const p = challenge.positions[i];
      const observed = page.getByLabel("Memory observation", { exact: true });
      for (let t = 0; t < p.tricks.length; t++) {
        await expect(observed.locator(".card-face")).toHaveCount(4);
        await page.getByRole("button", { name: t === p.tricks.length - 1 ? "Choose lead" : "Next trick", exact: true }).click();
      }
      await expect(observed.locator(".card-face")).toHaveCount(0);
      await expect(observed.locator(".card-back")).toHaveCount(4);
      const choices = page.getByLabel("Possible leads");
      const before = (await choices.boundingBox())!;
      if (i === 0) await page.screenshot({ path: info.outputPath("memory-challenge-choice.png"), scale: "css" });
      const correct = p.choices.find(card => outstandingHigherCards(p, card).length === 0)!;
      await page.getByLabel("Possible leads").getByRole("button", { name: `${correct.rank} ${correct.suit}`, exact: true }).click();
      await expect(page.getByText("Good read!", { exact: true })).toBeVisible();
      const evidence = playedHigherCards(p, correct);
      await expect(observed.locator(".played-evidence")).toHaveCount(evidence.length);
      for (const card of evidence) {
        await expect(observed.locator(".played-evidence").getByRole("img", { name: formatCardLabel(card), exact: true })).toBeVisible();
      }
      const after = (await choices.boundingBox())!;
      expect(Math.abs(before.y - after.y)).toBeLessThanOrEqual(2);
      if (i === 0) await page.screenshot({ path: info.outputPath("memory-challenge-feedback.png"), scale: "css" });
      const next = page.getByRole("button", { name: i === 4 ? "Results" : "Next round", exact: true });
      await next.scrollIntoViewIfNeeded();
      await expect(next).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await next.click();
    }
    await expect(page.getByLabel("Memory challenge result")).toContainText("Perfect memory");
    await expect(page.getByLabel("Memory challenge result")).toContainText("5 / 5");
    expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), cardMemoryChallengeKey)).toEqual({ barbu: { best: 5, rounds: 1, perfect: 1 } });
    await page.screenshot({ path: info.outputPath("memory-challenge-result.png"), scale: "css" });
    await page.getByRole("button", { name: "Play again" }).click();
    await expect(page.locator(".contract-status")).toContainText("0 / 5");
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    const challengeTile = page.getByRole("button", { name: /^Read the table/ });
    await expect(challengeTile).toContainText(/Best 5\/5.*Hard/);
    await expect(page.getByRole("button", { name: /^Who's out\?/ })).toContainText("5 rounds");
    await page.screenshot({ path: info.outputPath("memory-challenge-home-record.png"), scale: "css" });
    await page.reload();
    await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
    await expect(challengeTile).toContainText(/Best 5\/5.*Hard/);
    await challengeTile.click();
    await expect(page.getByText("Best 5/5", { exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("a missed lead explains the outstanding higher card and can be reviewed", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("barbu.practiceSeed.v1", "37"));
  await page.goto("/");
  await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
  await page.getByRole("button", { name: /^Read the table/ }).click();
  await page.getByRole("button", { name: "Start challenge" }).click();
  await page.getByRole("button", { name: "Choose lead" }).click();
  const p = startMemoryChallenge(37, "jack").positions[0];
  const wrong = p.choices.find(card => outstandingHigherCards(p, card).length > 0)!;
  await page.getByLabel("Possible leads").getByRole("button", { name: `${wrong.rank} ${wrong.suit}`, exact: true }).click();
  await expect(page.getByText("Not guaranteed", { exact: true })).toBeVisible();
  await expect(page.locator(".challenge-copy")).toContainText(formatCardLabel(outstandingHigherCards(p, wrong)[0]));
  await expect(page.getByLabel("Memory observation", { exact: true }).locator(".played-evidence")).not.toHaveCount(0);
  await expect(page.locator(".contract-status")).toContainText("0 / 5");
  await page.getByText("Review played cards", { exact: true }).click();
  await expect(page.locator(".evidence-cards .card-face")).toHaveCount(4);
  await page.getByRole("button", { name: "Next round" }).click();
  await expect(page.getByLabel("Round 2 of 5")).toBeVisible();
});

for (const goal of ["replay", "next level"] as const) {
  test(`Jack results offer a concrete ${goal} goal`, async ({ page }, info) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.addInitScript(() => localStorage.setItem("barbu.practiceSeed.v1", "37"));
    await page.goto("/");
    await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
    await page.getByRole("button", { name: /^Read the table/ }).click();
    await page.getByRole("button", { name: "Start challenge" }).click();
    for (const [i, position] of startMemoryChallenge(37, "jack").positions.entries()) {
      await page.getByRole("button", { name: "Choose lead" }).click();
      const wantCorrect = goal === "next level" || i < 3;
      const choice = position.choices.find(card => (outstandingHigherCards(position, card).length === 0) === wantCorrect)!;
      await page.getByLabel("Possible leads").getByRole("button", { name: `${choice.rank} ${choice.suit}`, exact: true }).click();
      await page.getByRole("button", { name: i === 4 ? "Results" : "Next round", exact: true }).click();
    }
    await page.screenshot({ path: info.outputPath("memory-challenge-goal.png"), scale: "css" });
    if (goal === "next level") {
      await expect(page.getByRole("button", { name: "Play again", exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Change level", exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Try Black Lady", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Trick 1 of 2" })).toBeVisible();
    } else {
      await page.getByRole("button", { name: "Beat your 3/5", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Trick 1 of 1" })).toBeVisible();
    }
    await expect(page.locator(".contract-status")).toContainText("0 / 5");
  });
}

test("Who's out? hides the table, reveals the discard, and keeps separate records", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const leadRecords = { barbu: { best: 5, rounds: 1, perfect: 1 } };
  await page.addInitScript(({ key, value }) => {
    if (!localStorage.getItem("barbu.practiceSeed.v1")) localStorage.setItem("barbu.practiceSeed.v1", "37");
    localStorage.setItem(key, value);
  }, { key: cardMemoryChallengeKey, value: JSON.stringify(leadRecords) });
  await page.goto("/");
  await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
  await page.getByRole("button", { name: /^Who's out\?/ }).click();
  await page.getByRole("radio", { name: /Barbu/ }).check();
  await expect(page.getByText("Best 5/5", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Start challenge" }).click();

  const observation = page.getByLabel("Memory observation", { exact: true });
  const choices = page.getByRole("group", { name: "Possible players" });
  const challenge = startVoidChallenge(37, "barbu");
  for (const [i, position] of challenge.positions.entries()) {
    const clue = voidMemoryEvidence(position)!;
    await expect(choices.getByRole("button").first()).toBeDisabled();
    for (const [index] of position.tricks.entries()) {
      await expect(observation.locator(".card-face")).toHaveCount(4);
      await page.getByRole("button", { name: index + 1 === position.tricks.length ? "Choose player" : "Next trick", exact: true }).click();
    }
    await expect(observation.locator(".card-face")).toHaveCount(0);
    await expect(observation.locator(".card-back")).toHaveCount(4);
    const before = (await choices.boundingBox())!;
    if (i === 0) await page.screenshot({ path: info.outputPath("whos-out-choice.png"), scale: "css" });
    const choice = i > 0 ? clue.discard.seat : voidChoiceSeats.find(seat => seat !== clue.discard.seat)!;
    await choices.getByRole("button", { name: scoreSeatLabel(choice), exact: true }).click();
    await expect(choices.getByRole("button", { name: scoreSeatLabel(choice), exact: true })).toBeDisabled();
    if (i === 0) {
      await expect(page.getByText(`The clue was at ${scoreSeatLabel(clue.discard.seat)}`, { exact: true })).toBeVisible();
      await expect(choices.locator(".missed-choice")).toHaveText(scoreSeatLabel(choice));
    } else await expect(page.getByText("Good read!", { exact: true })).toBeVisible();
    await expect(observation.locator(".played-evidence").getByRole("img", { name: formatCardLabel(clue.discard.card), exact: true })).toBeVisible();
    const after = (await choices.boundingBox())!;
    expect(Math.abs(before.y - after.y)).toBeLessThanOrEqual(2);
    if (i === 0) await page.screenshot({ path: info.outputPath("whos-out-feedback.png"), scale: "css" });
    await page.getByRole("button", { name: i === 4 ? "Results" : "Next round", exact: true }).click();
  }
  await expect(page.getByLabel("Memory challenge result")).toContainText("4 / 5");
  await expect(page.getByRole("button", { name: "Beat your 4/5", exact: true })).toBeVisible();
  const records = await page.evaluate(keys => keys.map(key => JSON.parse(localStorage.getItem(key)!)), [cardMemoryChallengeKey, voidMemoryChallengeKey]);
  expect(records).toEqual([leadRecords, { barbu: { best: 4, rounds: 1, perfect: 0 } }]);
  await page.reload();
  await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Read the table/ })).toContainText(/Best 5\/5.*Hard/);
  await expect(page.getByRole("button", { name: /^Who's out\?/ })).toContainText(/Best 4\/5.*Hard/);
  await page.getByRole("button", { name: /^Who's out\?/ }).click();
  await expect(page.getByText("Best 4/5", { exact: true })).toBeVisible();
});
