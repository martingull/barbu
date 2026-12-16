import { expect, test, type Page } from "@playwright/test";
import { startCashWinner } from "../../src/domain/cashWinner";
import { startCountChallenge } from "../../src/domain/cardMemoryChallenge";

const selection = ["selection_feedback", {}];
const play = ["impact_feedback", { style: "light" }];
const success = ["notification_feedback", { type: "success" }];

async function openCounting(page: Page) {
  await page.addInitScript(() => {
    const pulses: unknown[] = [];
    localStorage.setItem("barbu.practiceSeed.v1", "12");
    Object.assign(window, {
      countingHaptics: pulses,
      isTauri: true,
      __TAURI_INTERNALS__: {
        invoke: async (command: string, args?: object) => {
          if (command.startsWith("plugin:haptics|")) pulses.push([command.split("|")[1], args ?? {}]);
          if (command === "plugin:barbu-purchases|request") return { available: false, purchasesEnabled: false };
        }
      }
    });
  });
  await page.goto("/");
  await page.getByRole("tab", { name: "Card Counting", exact: true }).click();
  return () => page.evaluate(() => (window as unknown as { countingHaptics: unknown[] }).countingHaptics);
}

const action = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
const back = (page: Page) => page.locator("header").getByRole("button", { name: "Table", exact: true }).click();

test("Count trumps pulses once for a correct answer and stays silent during observation and review", async ({ page }) => {
  const pulses = await openCounting(page);
  const position = startCountChallenge(12, "jack").positions[0];
  const answer = position.groups.flat().filter(card => card.suit === position.suit).length;
  await action(page, /^Count trumps/).click();
  await action(page, "Start challenge").click();
  await action(page, "Choose total").click();
  expect(await pulses()).toEqual([]);
  await page.getByRole("group", { name: "Possible counts" }).getByRole("button", { name: String(answer), exact: true }).click();
  expect(await pulses()).toEqual([success]);
  await action(page, "Next round").click();
  expect(await pulses()).toEqual([success]);
});

test("Dodge the points acknowledges a missed answer without pulsing on replay", async ({ page }) => {
  const pulses = await openCounting(page);
  await action(page, /^Dodge the points/).click();
  await action(page, "Next trick").click();
  await action(page, "Answer from memory").click();
  expect(await pulses()).toEqual([]);
  await page.getByLabel("Possible leads").getByRole("button", { name: "2 S", exact: true }).click();
  await expect(page.getByText("Not quite", { exact: true })).toBeVisible();
  await action(page, "Second trick").click();
  await action(page, "First trick").click();
  await action(page, "Next round").click();
  expect(await pulses()).toEqual([play]);
});

test("Cash your winner pulses for selection, a played card and a solved ending", async ({ page }) => {
  const pulses = await openCounting(page);
  const ending = startCashWinner(12).positions[0];
  if (ending.kind !== "promote") throw Error("Expected the opening promotion ending");
  const hand = page.getByLabel("Your ending hand");
  const first = hand.getByRole("button", { name: `${ending.high.rank} ${ending.high.suit}`, exact: true });
  await action(page, /^Cash your winner/).click();
  await first.click();
  await first.click();
  await action(page, "Play card").click();
  await action(page, "Next trick").click();
  await hand.getByRole("button").click();
  await action(page, "Play card").click();
  await action(page, "Next round").click();
  expect(await pulses()).toEqual([selection, play, selection, success]);
});

test("Full hands and techniques honour the same live haptics switch", async ({ page }) => {
  const pulses = await openCounting(page);
  await action(page, /^Hearts: Avoid penalties/).click();
  await page.locator("button.full-hand-card.illegal").first().click();
  expect(await pulses()).toEqual([]);
  await page.locator("button.full-hand-card.legal").first().dblclick();
  await action(page, "Next trick").click();
  expect(await pulses()).toEqual([selection, play]);
  for (let turn = 2; turn <= 3; turn++) {
    await page.locator("button.full-hand-card.legal").first().click();
    await action(page, "Play card").click();
    await action(page, turn === 3 ? "Answer memory" : "Next trick").click();
  }
  const answer = page.getByRole("region", { name: "Memory question" }).getByRole("button").first();
  await answer.click();
  await answer.click();
  await action(page, "Check memory").click();
  const checked = (await answer.getAttribute("class"))?.split(" ").includes("correct") ? success : play;
  const handPulses = [selection, play, selection, play, selection, play, selection, checked];
  expect(await pulses()).toEqual(handPulses);
  await back(page);

  async function checkTechnique() {
    await action(page, /^Count one suit/).click();
    await action(page, "Answer memory").click();
    const count = page.getByRole("region", { name: "Memory question" }).getByRole("button", { name: "3", exact: true });
    await count.click();
    await count.click();
    await action(page, "Check memory").click();
    await expect(page.getByText(/^Correct\./)).toBeVisible();
    await back(page);
  }
  await checkTechnique();
  const expected = [...handPulses, selection, success];
  expect(await pulses()).toEqual(expected);

  await action(page, "Settings").click();
  const toggle = page.getByRole("switch", { name: "Haptic feedback" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await action(page, "Back").click();
  await checkTechnique();
  await action(page, /^Hearts: Avoid penalties/).click();
  await page.locator("button.full-hand-card.legal").first().click();
  await action(page, "Play card").click();
  expect(await pulses()).toEqual(expected);
});
