import { expect, test } from "@playwright/test";
import { standardDeck } from "../../src/domain/deck";
import { heartsMasterCard } from "../../src/domain/heartsLearning";
import { heartsPoints, legalHeartsCards } from "../../src/domain/heartsRules";
import { heartsScoredSeatPenalties } from "../../src/domain/heartsSession";
import { trickWinner } from "../../src/domain/trickTakingRules";
import { heartsDef, heartsStrategyTopics } from "../../src/games/hearts";
import { drillDecision, drillTableCards } from "../../src/lessons/drillDecision";
import { heartsReviewAdapter } from "../../src/lessons/hearts/review";
import { heartsStrategyPositions, heartsStrategySteps } from "../../src/lessons/hearts/strategy";
import { heartsStrategyCourses } from "../../src/lessons/hearts/strategyCourses";

const deck = standardDeck();
const card = (id: string) => deck.find(item => item.id === id)!;

test("Hearts strategy topics register complete graded positions and independent companions", () => {
  const seen = new Set<string>();
  for (const topic of heartsStrategyTopics) {
    expect(heartsDef.learnSteps.find(step => step.id === topic.id)?.action).toBe(topic.action);
    expect(heartsStrategyCourses.find(course => course.pathStepId === topic.id)?.practiceTarget).toEqual({ kind: "practice", game: "hearts", action: topic.action });
    const steps = heartsStrategySteps(topic.action);
    expect(steps.map(step => step.teaching?.stage)).toEqual(["worked", "supported", "independent"]);
    for (const [index, base] of steps.entries()) {
      const review = heartsReviewAdapter.load({ skillId: topic.id, title: topic.title, action: topic.action, position: index, lessonAttempt: 1, reviewAttempt: 0 }, 7);
      expect(review).toMatchObject({ scenarioId: base.followUp!.scenarioId, teaching: { stage: "independent" } });
      for (const [version, step] of [base, base.followUp!].entries()) {
        const position = heartsStrategyPositions[topic.action][version][index];
        const { trick } = step;
        expect(seen.has(step.scenarioId!)).toBe(false);
        seen.add(step.scenarioId!);
        const visible = [...trick.hand, ...trick.tableBeforeChoice.map(play => play.card), ...(step.referenceHand?.cards ?? [])];
        expect(new Set(visible.map(item => item.id)).size).toBe(visible.length);
        expect(trick.hand.filter(item => drillDecision(step, item).result.clean).map(item => item.id)).toEqual(position.good);
        expect(trick.hand.some(item => !drillDecision(step, item).result.clean)).toBe(true);
        if (!step.choiceMode) {
          expect(trick.legalCardIds).toEqual(legalHeartsCards(trick.hand, trick.tableBeforeChoice[0].card.suit, false, true).map(item => item.id));
          for (const item of trick.hand.filter(item => trick.legalCardIds.includes(item.id))) {
            const table = drillTableCards(step, item), winner = trickWinner(table)!;
            const rows = step.breakdownByCard![item.id].rows;
            expect(table).toHaveLength(4);
            if (!position.penalties) {
              expect(rows.find(row => row.label === "Trick points")?.value).toBe(String(table.reduce((sum, play) => sum + heartsPoints(play.card), 0)));
              expect(rows.find(row => row.label === "Winner")?.value).toBe(({ Tutor: "North", Right: "East", You: "South", Left: "West" })[winner.seat]);
            }
          }
        }
        if (topic.action === "pass-plan") expect(visible).toHaveLength(13);
        if (topic.action === "card-memory" && index < 2) expect(heartsMasterCard(card(position.good[0]), position.played!.split(" ").map(card))).toBe(true);
      }
    }
  }
});

test("Hearts score strategy uses settled moon points and distinguishes pending penalty points", () => {
  const [lead, danger, moon] = heartsStrategySteps("match-pressure");
  expect(lead.breakdownByCard!.QS.rows).toContainEqual({ label: "Minimum match totals", value: "South 32 · North 100 · West 53 · East 69" });
  expect(danger.breakdownByCard!.AD.rows).toContainEqual({ label: "Match after hand", value: "South 100 · North 26 · West 35 · East 56" });
  expect(heartsScoredSeatPenalties({ You: 26, Tutor: 0, Left: 0, Right: 0 })).toEqual({ You: 0, Tutor: 26, Left: 26, Right: 26 });
  expect(moon.breakdownByCard!.AC.rows).toContainEqual({ label: "Match after hand", value: "South 75 · North 106 · West 96 · East 86" });
  expect(moon.breakdownByCard!["2C"].rows).toContainEqual({ label: "Match after hand", value: "South 100 · North 80 · West 70 · East 61" });
  expect(moon.contextSummaryAfterByCard!["2C"]).toEqual([
    { label: "South total", value: "100" }, { label: "North total", value: "80" },
    { label: "West total", value: "70" }, { label: "East total", value: "61" }
  ]);
  expect(heartsMasterCard(card("JC"), [card("AC"), card("KC")])).toBe(false);
});
