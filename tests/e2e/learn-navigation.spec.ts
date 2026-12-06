import { heartsDef } from "../../src/games/hearts";
import { barbuDef } from "../../src/games/barbu";
import { expect, test, type Page } from "@playwright/test";
import { bridgeCourses } from "../../src/lessons/bridge/courses";
import { bridgeDef, bridgeDefinitionFor } from "../../src/games/bridge";
import { bridgeBiddingPracticeSteps, bridgeContractSteps } from "../../src/lessons/bridge/exercises";
import { bridgeCallLabel } from "../../src/domain/bridgeAuction";
import { newBridgeSystem } from "../../src/domain/bridgeSystems";
import { bridgeChoiceSteps, bridgeLearningSteps } from "../../src/lessons/bridge/learning";
import { legacyBridgePreference } from "../fixtures/legacyBridgePreference";
import { registry } from "../../src/games/gameRegistry";
import "../../src/games";

async function expectLearningLayout(page: Page) {
  const surface = page.locator(".table-play-surface.flow-play");
  await expect(surface).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const panel = await surface.locator(".table-play-panel").boundingBox();
  const blocks = await surface.locator(".table-play-panel > *").evaluateAll(elements =>
    elements.map(element => element.getBoundingClientRect()).filter(box => box.height > 0 && box.width > 0)
      .map(box => ({ top: box.top, bottom: box.bottom })));
  for (let index = 1; index < blocks.length; index++) {
    expect(blocks[index].top).toBeGreaterThanOrEqual(blocks[index - 1].bottom - 1);
  }
  const boardRegion = surface.locator(".play-board-region");
  const board = await boardRegion.count() ? await boardRegion.boundingBox() : null;
  if (board) expect(board.y + board.height).toBeLessThanOrEqual(panel!.y);
  const hand = surface.locator(".full-hand-cards");
  if (await hand.count()) {
    const actions = await surface.locator(".action-row").boundingBox();
    for (const row of await hand.all()) {
      const cards = await row.boundingBox();
      expect(cards!.y + cards!.height + 4).toBeLessThanOrEqual(actions!.y);
    }
    expect(actions!.y + actions!.height).toBeLessThanOrEqual(await page.evaluate(() => innerHeight));
  }
}

test("games share Learn, Guided and Play while skill activities use Learn without duplicate modes", async ({ page }, info) => {
  for (const [game, exercise] of [
    ["Barbu", "No Hearts"], ["Hearts", "Pass three"], ["Whist", "Follow suit"],
    ["Spades", "Follow suit"], ["Bridge", "Opening bids"], ["Gin Rummy", "Sets and runs"], ["Card Counting I", "Count trumps"]
  ]) {
    await page.goto("/");
    await page.getByRole("button", { name: `Open ${game}`, exact: true }).click();
    if (game === "Card Counting I") {
      await expect(page.getByRole("tab")).toHaveCount(0);
    } else {
      await expect(page.getByRole("tab")).toHaveText(["Learn", "Guided", "Play"]);
      await page.getByRole("tab", { name: "Learn", exact: true }).click();
    }
    await expect(page.getByLabel("Continue learning")).toBeVisible();
    await expect(page.getByRole("button", { name: "Start guided hand", exact: true })).toHaveCount(0);
    if (game !== "Card Counting I") {
      const resources = page.getByRole("region", { name: "Learning resources", exact: true });
      await expect(resources).toHaveCount(1);
      expect(await page.locator(".learn-panel > section").first().getAttribute("aria-label")).toBe("Learning resources");
      const rules = resources.getByRole("button").first();
      await expect(rules.locator("strong")).toHaveText("Game rules");
      await expect(rules.locator("small")).toHaveText("Read the rules, scoring and variations.");
      const resourcesBox = (await resources.boundingBox())!;
      const nextBox = (await page.getByLabel("Continue learning").boundingBox())!;
      expect(resourcesBox.y + resourcesBox.height).toBeLessThanOrEqual(nextBox.y);
      if (game === "Hearts") await page.screenshot({ path: info.outputPath("hearts-game-rules-entry.png"), fullPage: true });
      await rules.click();
      await expect(page.getByRole("heading", { name: `${game} rules`, exact: true })).toBeVisible();
      await expect(page.getByRole("region", { name: "Game rules", exact: true })).toBeVisible();
      await page.locator(`header[aria-label="${game} rules"]`).getByRole("button", { name: "Table", exact: true }).click();
      await page.getByRole("tab", { name: "Learn", exact: true }).click();
    }
    await expect(page.getByRole("button", { name: /Quick drill/ })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Guided lessons", exact: true })).toHaveCount(0);
    const expectedSkills = game === "Card Counting I" ? registry.get("card-counting")!.practiceGroups.flatMap(group => group.entries ?? []).length : game === "Bridge" ? bridgeDefinitionFor(newBridgeSystem).learnSteps.length
      : registry.get(game.toLowerCase().replaceAll(" ", "-"))!.learnSteps.length + (game === "Hearts" ? 1 : 0);
    await expect(page.locator(".learn-skill")).toHaveCount(expectedSkills);
    const skillIds = await page.locator(".learn-skill").evaluateAll(rows => rows.map(row => row.getAttribute("data-skill")));
    expect(new Set(skillIds).size).toBe(skillIds.length);
    if (game === "Bridge") expect(skillIds).toEqual(bridgeDefinitionFor(newBridgeSystem).learnSteps.map(step => step.id));
    await page.getByRole("button", { name: game === "Card Counting I" ? new RegExp(`^${exercise}\\b`) : `Try cards: ${exercise}`, exact: game !== "Card Counting I" }).click();
    await expect(page.getByRole("tablist")).toHaveCount(0);
    await expectLearningLayout(page);
    await page.screenshot({ path: info.outputPath(`${game}-exercise.png`), fullPage: true });
    await page.locator("header").getByRole("button", { name: "Table", exact: true }).click();
    if (game === "Card Counting I") await expect(page.getByRole("region", { name: "Learn", exact: true })).toBeVisible();
    else await expect(page.getByRole("tab", { name: "Learn", exact: true })).toHaveAttribute("aria-selected", "true");
  }
});

test("Hearts breaking lesson stays ordered, fits small screens and replays the same skill", async ({ page }, info) => {
  for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 640 }, { width: 1024, height: 768 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    await page.screenshot({ path: info.outputPath(`learn-menu-${viewport.width}.png`), fullPage: true });
    await page.getByRole("button", { name: "Try cards: Break hearts", exact: true }).click();
    for (const [index, id] of ["2 H", "K H", "6 D"].entries()) {
      await expectLearningLayout(page);
      if (index === 1) {
        await expect(page.locator(".drill-hand .hand-card.legal")).toHaveCount(1);
        await expect(page.locator(".drill-hand .hand-card.illegal")).toHaveCount(2);
      }
      await page.getByLabel("Your drill hand").getByRole("button", { name: id, exact: true }).click();
      await page.getByRole("button", { name: "Check answer", exact: true }).click();
      await expect(page.getByLabel("Drill decision")).toContainText("Good");
      await expect(page.getByLabel("Drill decision")).toContainText([
        "This lead breaks hearts", "only because they have no hearts", "Hearts are allowed, not required"
      ][index]);
      await expectLearningLayout(page);
      await page.screenshot({ path: info.outputPath(`hearts-breaking-${viewport.width}-${index}.png`), fullPage: true });
      await page.getByRole("button", { name: index === 2 ? "Finish topic" : "Next decision", exact: true }).click();
    }
    await page.getByRole("button", { name: "Try again", exact: true }).click();
    await expect(page.getByRole("region", { name: "Turn guidance" })).toContainText("have only hearts left");
    await expect(page.getByLabel("Drill progress")).toContainText("0 / 3");
  }
});

test("legacy Barbu review flags do not add skills or reset completed lessons", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("barbu.courseProgress.v1", JSON.stringify({
    "meet-contract": true, "generated-drill": true, review: true
  })));
  await page.goto("/");
  await page.getByRole("button", { name: "Open Barbu", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await expect(page.getByLabel("Barbu course progress")).toContainText(`1 / ${barbuDef.learnSteps.length} complete`);
  await expect(page.locator('[data-skill="meet-contract"]')).toContainText("Complete");
  await expect(page.locator('[data-skill="generated-drill"], [data-skill="review"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Continue lesson", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Spot the danger", exact: true })).toBeVisible();
});

test("Barbu review does not offer a replay of another game's exercise", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("barbu.playHistory.v1", JSON.stringify([
    { id: "hearts-latest", completedAt: new Date().toISOString(), results: [
      { contract: "Hearts", cardLabel: "KH", outcome: "good", reason: "followed_suit", clean: true }
    ] },
    { id: "barbu-earlier", completedAt: new Date().toISOString(), results: [
      { contract: "No Hearts", cardLabel: "4C", outcome: "good", reason: "avoided_penalty", clean: true }
    ] }
  ])));
  await page.goto("/");
  await page.getByRole("button", { name: "Open Barbu", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await page.getByRole("button", { name: /^Review results/ }).click();
  await expect(page.getByLabel("Review contract results")).toContainText("No Hearts");
  await expect(page.getByRole("button", { name: "Replay Hearts", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Replay No Hearts", exact: true }).first().click();
  await expect(page.getByLabel("Drill progress")).toContainText("0 / 4");
});

test("Bridge guided topics use the common lesson loop and preserve progress on reload", async ({ page }, info) => {
  test.setTimeout(60_000);
  await legacyBridgePreference(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open Bridge", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  const path = bridgeDef.learnSteps;
  for (const [index, step] of path.entries()) {
    await page.getByLabel("Continue learning").getByRole("button").click();
    if (step.kind === "mini-hand") {
      if (step.action === "both-hands") {
        for (const [i, pair] of [["A D", "2 D"], ["K H", "A H"], ["K C", "A C"]].entries()) {
          for (const card of pair) {
            await page.getByRole("button", { name: card, exact: true }).click();
            await page.getByRole("button", { name: "Play card", exact: true }).click();
          }
          await page.getByRole("button", { name: i === 2 ? "Finish mini-hand" : "Next trick", exact: true }).click();
        }
        await expect(page.getByRole("status")).toHaveText("Mini-hand complete.");
        await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
        continue;
      }
      for (const [trick, cards] of [["2 D", "K D"], ["2 C", "Q C"], ["A D", "3 D"], ["K C", "2 H"]].entries()) {
        for (const card of cards) {
          await page.getByRole("button", { name: card, exact: true }).click();
          await page.getByRole("button", { name: "Play card", exact: true }).click();
        }
        await page.getByRole("button", { name: trick === 3 ? "Finish mini-hand" : "Next trick", exact: true }).click();
      }
      await expect(page.getByRole("status")).toHaveText("Mini-hand complete.");
      await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
      continue;
    }
    const course = bridgeCourses.find(course => course.pathStepId === step.id)!;
    await expect(page.getByRole("heading", { name: course.title, exact: true })).toBeVisible();
    await expectLearningLayout(page);
    const examples = course.example.interactiveSteps ?? [];
    if (examples.length) {
      await page.getByRole("button", { name: "Play example", exact: true }).click();
    } else {
      await page.getByRole("button", { name: "See example", exact: true }).click();
      await expect(page.getByLabel(course.example.tableCards.length ? course.example.ariaLabel : "Bridge trick sequence")).toBeVisible();
      await expectLearningLayout(page);
      await page.screenshot({ path: info.outputPath(`${course.id}-example.png`), fullPage: true });
      await page.getByRole("button", { name: "Try cards", exact: true }).click();
    }
    for (let decision = 0; decision < 3 + examples.length; decision++) {
      if (step.action === "roles" || step.action === "winners") {
        const choice = bridgeChoiceSteps(step.action)[decision];
        await page.getByRole("button", { name: choice.options.find(option => option.id === choice.correct)!.label, exact: true }).click();
        await page.getByRole("button", { name: "Check answer", exact: true }).click();
      } else if (course.id === "bridge-contracts" || course.id === "bridge-bidding" || course.id === "bridge-responding" || course.id === "bridge-support") {
        await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeDisabled();
        await page.getByRole("button", { name: course.id === "bridge-contracts"
          ? `${bridgeContractSteps[decision].contract.target} tricks` : course.id === "bridge-responding"
            ? bridgeChoiceSteps("responding")[decision].correct : course.id === "bridge-support"
              ? bridgeCallLabel(bridgeChoiceSteps("support")[decision].correct) : bridgeCallLabel(bridgeBiddingPracticeSteps[decision].correctCall), exact: true }).click();
        await page.getByRole("button", { name: "Check answer", exact: true }).click();
      } else {
        const topic = course.id === "bridge-dummy" ? "dummy" : course.id === "bridge-defense" ? "defense" : "declarer";
        const step = [...examples, ...bridgeLearningSteps(topic)][decision];
        const card = step.trick.hand.find(card => step.trick.cardOutcomes?.[card.id] === "good")!;
        await page.locator(".drill-hand").getByRole("button", { name: `${card.rank} ${card.suit}`, exact: true }).click();
        await page.getByRole("button", { name: "Check answer", exact: true }).click();
      }
      await expectLearningLayout(page);
      await page.screenshot({ path: info.outputPath(`${course.id}-${decision}-feedback.png`), fullPage: true });
      await page.getByRole("button", { name: /^(Next decision|Finish practice|Finish topic)$/ }).click();
    }
    await expect(page.getByRole("status")).toHaveText(index === path.length - 1 ? "Bridge learning path complete." : "Topic complete.");
    await page.getByRole("button", { name: "Back to Learn", exact: true }).click();
    await expect(page.getByLabel("Bridge course progress")).toContainText(`${index + 1} / ${path.length} complete`);
  }
  await page.reload();
  await page.getByRole("button", { name: "Open Bridge", exact: true }).click();
  await page.getByRole("tab", { name: "Learn", exact: true }).click();
  await expect(page.getByLabel("Bridge course progress")).toContainText(`${path.length} / ${path.length} complete`);
  await page.getByRole("button", { name: "Reset lessons", exact: true }).click();
  await expect(page.getByLabel("Bridge course progress")).toContainText(`0 / ${path.length} complete`);
  await page.getByRole("button", { name: "Start lesson", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Read the contract", exact: true })).toBeVisible();
});

test("existing progress survives the merged menu and short hands stay beside actions", async ({ page }, info) => {
  await page.addInitScript(() => {
    localStorage.setItem("barbu.courseProgress.v1", JSON.stringify({ "hearts-object": true, "bridge-bidding": true }));
  });
  for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 640 }, { width: 1024, height: 768 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.getByRole("button", { name: "Open Hearts", exact: true }).click();
    await page.getByRole("tab", { name: "Learn", exact: true }).click();
    await expect(page.getByLabel("Hearts course progress")).toContainText(`1 / ${heartsDef.learnSteps.length} complete`);
    await expect(page.getByRole("button", { name: "Continue lesson", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Try cards: Avoid hearts", exact: true }).click();
    await expectLearningLayout(page);
    const hand = await page.locator(".drill-hand").boundingBox();
    const actions = await page.locator(".action-row").boundingBox();
    expect(actions!.y - hand!.y - hand!.height).toBeLessThan(16);
    await page.screenshot({ path: info.outputPath(`learn-${viewport.width}.png`), fullPage: true });
  }
});
