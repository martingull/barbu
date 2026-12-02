import { expect, test } from "@playwright/test";
import { createBeloteSession, transitionBeloteSession, belotePosition } from "../../src/domain/beloteSession";
import { chooseBeloteAction } from "../../src/domain/belotePolicy";
import { beloteCompletedDecisions, beloteDecisionMoment, belotePreferredDecision } from "../../src/domain/beloteDecisionReview";
import { legalBeloteCards } from "../../src/domain/beloteRules";
import { beloteDecisionCopy, beloteGuidedRecommendation } from "../../src/features/belote/beloteGuidance";
import { beloteSaveKey, saveBeloteSession } from "../../src/persistence/beloteSave";
import { beloteDef } from "../../src/games/belote";
import { createEuchreSession, transitionEuchreSession, euchrePosition } from "../../src/domain/euchreSession";
import { chooseEuchreAction } from "../../src/domain/euchrePolicy";
import { euchreCompletedDecisions, euchreDecisionMoment, euchrePreferredDecision } from "../../src/domain/euchreDecisionReview";
import { legalEuchreCards, euchreSide } from "../../src/domain/euchreRules";
import { euchreDecisionCopy, euchreGuidedRecommendation } from "../../src/features/euchre/euchreGuidance";
import { euchreSaveKey, saveEuchreSession } from "../../src/persistence/euchreSave";
import { euchreDef } from "../../src/games/euchre";

function beloteFixture() {
  for (let seed = 0; seed < 64; seed++) {
    let session = createBeloteSession(seed);
    while (!["complete", "passed_out"].includes(session.hand.phase)) {
      const hand = session.hand;
      const action = hand.phase === "review" ? { type: "next-trick" as const } : chooseBeloteAction(belotePosition(hand, hand.turn));
      const choice = hand.phase === "playing" && hand.turn === 2 && hand.contract && legalBeloteCards(hand.hands[2], hand.currentTrick, hand.contract.trump, 2)
        .find(card => beloteDecisionMoment(hand.hands[2], hand.currentTrick, hand.contract!.trump, card.id, hand.completedTricks.length + 1));
      session = transitionBeloteSession(session, choice ? { type: "play-card", cardId: choice.id } : action);
    }
    const decisions = beloteCompletedDecisions(session), preferred = belotePreferredDecision(decisions);
    if (preferred) return { key: beloteSaveKey, save: saveBeloteSession(session, "2026-12-02"), copy: beloteDecisionCopy(preferred).summary,
      title: beloteDef.learnSteps.find(step => step.action === beloteGuidedRecommendation(belotePosition(session.hand, 2), decisions).action)!.title,
      cards: 4 };
  }
  throw Error("No Belote comparison fixture.");
}
function euchreFixture() {
  for (let seed = 0; seed < 64; seed++) {
    let session = createEuchreSession(seed);
    while (!["complete", "passed_out"].includes(session.hand.phase)) {
      const hand = session.hand;
      const action = hand.phase === "review" ? { type: "next-trick" as const } : chooseEuchreAction(euchrePosition(hand, hand.turn));
      const choice = hand.phase === "playing" && hand.turn === 2 && hand.contract && legalEuchreCards(hand.hands[2], hand.currentTrick, hand.contract.trump)
        .find(card => euchreDecisionMoment(hand.hands[2], hand.currentTrick, hand.contract!, hand.inactiveSeat, card.id, hand.completedTricks.length + 1,
          hand.completedTricks.filter(trick => euchreSide(trick.winner) === euchreSide(hand.contract!.maker)).length));
      session = transitionEuchreSession(session, choice ? { type: "play-card", cardId: choice.id } : action);
    }
    const decisions = euchreCompletedDecisions(session), preferred = euchrePreferredDecision(decisions);
    if (preferred) return { key: euchreSaveKey, save: saveEuchreSession(session, "2026-12-02"), copy: euchreDecisionCopy(preferred).summary,
      title: euchreDef.learnSteps.find(step => step.action === euchreGuidedRecommendation(euchrePosition(session.hand, 2), decisions).action)!.title,
      cards: preferred.cards.length };
  }
  throw Error("No Euchre comparison fixture.");
}

for (const game of ["Belote", "Euchre"] as const) {
  test(`${game} independent review connects legal alternatives to Learn without editing the completed deal`, async ({ page }, info) => {
    const fixture = game === "Belote" ? beloteFixture() : euchreFixture();
    await page.setViewportSize({ width: 320, height: 568 });
    await page.addInitScript(({ key, save }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save)); }, fixture);
    await page.goto(game === "Belote" ? "/" : "/?preview=euchre&tab=learn");
    if (game === "Belote") await page.getByRole("button", { name: "Open Belote", exact: true }).click();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await page.getByRole("button", { name: `Continue ${game}`, exact: true }).click();
    const before = await page.evaluate(key => localStorage.getItem(key), fixture.key);
    const button = page.getByRole("button", { name: "Review your decisions", exact: true });
    const recap = page.getByRole("region", { name: "Your hand in review", exact: true });
    await expect(recap).toHaveCount(0);
    await button.click();
    await expect(recap).toContainText(fixture.copy);
    await recap.locator("summary").first().click();
    await expect(recap.locator("details[open] img")).toHaveCount(fixture.cards);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath("independent-review.png"), fullPage: true, scale: "css" });
    await page.getByRole("button", { name: "Hide decision review", exact: true }).click();
    await expect(recap).toHaveCount(0);
    await button.click();
    await page.getByRole("button", { name: `Practise ${fixture.title}`, exact: true }).click();
    await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeVisible();
    expect(await page.evaluate(key => localStorage.getItem(key), fixture.key)).toBe(before);
    expect(await page.evaluate(() => localStorage.getItem("barbu.courseProgress.v1"))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem("barbu.learningEvidence.v1"))).toBeNull();
    await page.getByRole("button", { name: "Table", exact: true }).first().click();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await page.getByRole("button", { name: `Continue ${game}`, exact: true }).click();
    await expect(button).toBeVisible();
    await page.getByRole("button", { name: game === "Belote" ? "Next deal" : "Next hand", exact: true }).click();
    await expect(button).toHaveCount(0);
  });
}

for (const game of ["Belote", "Euchre"] as const) {
  test(`${game} passed-out review records calls without inventing card decisions`, async ({ page }) => {
    let belote = createBeloteSession(1), euchre = createEuchreSession(1);
    for (let i = 0; i < 8; i++) {
      belote = transitionBeloteSession(belote, { type: "pass" });
      euchre = transitionEuchreSession(euchre, { type: "pass" });
    }
    const fixture = game === "Belote" ? { key: beloteSaveKey, save: saveBeloteSession(belote, "2026-12-02") }
      : { key: euchreSaveKey, save: saveEuchreSession(euchre, "2026-12-02") };
    await page.addInitScript(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)), fixture);
    await page.goto(game === "Belote" ? "/" : "/?preview=euchre&tab=learn");
    if (game === "Belote") await page.getByRole("button", { name: "Open Belote", exact: true }).click();
    await page.getByRole("tab", { name: "Play", exact: true }).click();
    await page.getByRole("button", { name: `Continue ${game}`, exact: true }).click();
    await page.getByRole("button", { name: "Review your decisions", exact: true }).click();
    const calls = page.getByRole("region", { name: game === "Belote" ? "Your taking round in review" : "Your calling round in review", exact: true });
    await expect(calls.locator("li")).toHaveCount(8);
    await expect(page.getByRole("region", { name: "Your hand in review", exact: true })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Suggested next lesson", exact: true })).toBeVisible();
  });
}
