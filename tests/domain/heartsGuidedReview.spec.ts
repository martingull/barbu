import { expect, test } from "@playwright/test";
import { heartsAvoidanceExample, heartsLearningPass, heartsLearningRecap, heartsLearningTrick, heartsLearningSelection, heartsLearningRecommendation, type HeartsLearningPosition } from "../../src/domain/heartsLearning";
import { createHeartsGuidedSession, transitionHeartsGuidedSession } from "../../src/domain/heartsGuidedSession";
import { heartsGuidance, heartsGuidedReview, heartsPassGuidance, heartsGuidedRecommendation } from "../../src/features/hearts/heartsGuidance";
import { generateHeartsGuidedFollowUp } from "../../src/domain/heartsPractice";
import { heartsGuidedFollowUpStep } from "../../src/lessons/hearts/exercises";
import { heartsHandEngine } from "../../src/domain/handEngine";
import { heartsLessonTakeaway } from "../../src/lessons/hearts/takeaways";
import { trickWinner } from "../../src/domain/trickTakingRules";
import { heartsPoints } from "../../src/domain/heartsRules";
import type { Card, CompletedHandTrick, Seat } from "../../src/domain/types";

function trick(ids: string[], seats: Seat[] = ["Tutor", "Right", "You", "Left"]): CompletedHandTrick {
  const cards = ids.map((id, i) => ({ seat: seats[i], card: { id, label: id, rank: id.slice(0, -1), suit: id.slice(-1) as Card["suit"] } }));
  const winner = trickWinner(cards)!;
  return { cards, winner: winner.seat, winnerIndex: seats.indexOf(winner.seat),
    penalty: cards.reduce((sum, play) => sum + heartsPoints(play.card), 0), outcome: "stayed_clear" };
}

test("guided review explains the led-suit winner and all penalty cards", () => {
  const completed = trick(["9C", "QS", "AH", "KC"]);
  expect(heartsLearningTrick(completed)).toMatchObject({
    winner: { seat: "Left", card: { id: "KC" } }, points: 14, hearts: 1, queen: true, followedSuit: false
  });
  const review = heartsGuidedReview(completed)!;
  expect(review.winning).toBe("West wins with K♣, the highest card in clubs.");
  expect(review.scoring).toBe("1 heart + Q♠ (13) = 14 points for West.");
  expect(review.choice).toContain("A♥ was off-suit, so it could not win");
  expect(review.next).toBe("West leads next.");
});

test("clean wins and unavoidable penalties are facts, not tactical mistakes", () => {
  const clean = heartsGuidedReview(trick(["2C", "KC", "AC", "4C"]))!;
  expect(clean.scoring).toBe("No hearts or Q♠: nobody takes points.");
  expect(clean.choice).toContain("followed suit and won");
  expect(clean.next).toBe("You lead next.");
  const points = heartsGuidedReview(trick(["3H", "6H", "AH", "KH"]))!;
  expect(points.scoring).toBe("4 hearts = 4 points for You.");
  expect(JSON.stringify(points)).not.toMatch(/mistake|risky|should have|bad/i);
});

test("a guided revisit names a legal losing alternative only for a settled trick comparison", () => {
  const completed = trick(["9C", "QS", "4C", "KC"], ["Tutor", "Right", "Left", "You"]);
  const hand = [...completed.cards.slice(3).map(play => play.card), ...trick(["2C", "5H"]).cards.map(play => play.card)];
  const position: HeartsLearningPosition = {
    playerHand: hand, currentTrick: completed.cards.slice(0, 3), legalCardIds: ["KC", "2C"], trickNumber: 7,
    completedTricks: [trick(["AD", "2D", "6H", "3D"]), trick(["AS", "2S", "7H", "3S"], ["Right", "You", "Left", "Tutor"])]
  };
  const example = heartsAvoidanceExample(position, "KC");
  expect(example).toMatchObject({ action: "queen", trickNumber: 7, points: 13, played: { id: "KC" }, alternative: { id: "2C" } });
  expect(heartsGuidedRecommendation([completed], example)).toEqual({
    action: "queen", followUp: "guided-queen", summary: "On trick 7, K♣ took 13 points. Playing 2♣ instead would have lost the trick."
  });
  const selfQueen = trick(["9S", "10S", "4S", "QS"], ["Left", "Tutor", "Right", "You"]);
  const selfExample = heartsAvoidanceExample({ ...position, currentTrick: selfQueen.cards.slice(0, 3),
    playerHand: [selfQueen.cards[3].card, trick(["5S"]).cards[0].card], legalCardIds: ["QS", "5S"] }, "QS");
  expect(selfExample).not.toBeNull();
  expect(heartsGuidedRecommendation([selfQueen], selfExample)?.followUp).toBe("guided-own-queen");
  const heartTrick = trick(["9H", "7H", "8H", "AH"], ["Tutor", "Right", "Left", "You"]);
  expect(heartsAvoidanceExample({ ...position, currentTrick: heartTrick.cards.slice(0, 3),
    playerHand: [heartTrick.cards[3].card, hand[2]], legalCardIds: ["AH", "5H"] }, "AH"))
    .toMatchObject({ action: "avoid", points: 4, alternative: { id: "5H" } });
  for (const incomplete of [
    { ...position, currentTrick: position.currentTrick.slice(0, 2) },
    { ...position, completedTricks: position.completedTricks.slice(0, 1) },
    { ...position, legalCardIds: ["KC"] },
    { ...position, currentTrick: trick(["9C", "10C", "4C", "KC"]).cards.slice(0, 3) }
  ]) expect(heartsAvoidanceExample(incomplete, "KC")).toBeNull();
  expect(heartsAvoidanceExample(position, "5H")).toBeNull();
  expect(heartsAvoidanceExample(position, "2C")).toBeNull();
});

test("guided follow-ups test a new last-seat decision without showing the answer", () => {
  for (const [action, duck, collect, offSuit, points] of [
    ["guided-avoid", "4D", "KD", "8S", 1],
    ["guided-queen", "8S", "KS", "4C", 13],
    ["guided-own-queen", "5S", "QS", "9C", 13]
  ] as const) {
    const scenario = generateHeartsGuidedFollowUp(action);
    const ids = [...scenario.playerHand, ...scenario.tableBeforeChoice.map(play => play.card)].map(card => card.id);
    expect(new Set(ids).size).toBe(6);
    expect(scenario.tableBeforeChoice.map(play => play.seat)).toEqual(["Left", "Tutor", "Right"]);
    expect(scenario.tableAfterChoice).toEqual([]);
    expect(scenario.legalCardIds).toEqual([duck, collect]);
    expect(scenario.outcomes.find(outcome => outcome.cardId === duck)).toMatchObject({ outcomeKind: "good", winner: "Tutor" });
    expect(scenario.outcomes.find(outcome => outcome.cardId === collect))
      .toMatchObject({ outcomeKind: "penalty", winner: "You", penalty: points });
    expect(scenario.outcomes.find(outcome => outcome.cardId === offSuit)).toMatchObject({ outcomeKind: "illegal" });
    const step = heartsGuidedFollowUpStep(action);
    expect(step.teaching).toBeUndefined();
    expect(step.followUp).toBeUndefined();
    expect(scenario.prompt).not.toContain(duck);
  }
});

test("guided sessions record only a played comparison and replay the same deal without it", () => {
  let state = createHeartsGuidedSession(23);
  for (const card of state.session.fullHand.playerHand.slice(0, 3))
    state = transitionHeartsGuidedSession(state, { type: "select-pass", cardId: card.id });
  state = transitionHeartsGuidedSession(state, { type: "pass" });
  const firstHand = state.session.fullHand;
  for (let i = 0; i < 13; i++) {
    const hand = state.session.fullHand;
    const target = hand.legalCardIds.find(id => heartsAvoidanceExample(hand, id));
    expect(transitionHeartsGuidedSession(state, { type: "play-card", cardId: "unknown" })).toBe(state);
    state = transitionHeartsGuidedSession(state, { type: "play-card", cardId: target ?? hand.legalCardIds[0] });
    if (i < 12) state = transitionHeartsGuidedSession(state, { type: "next-trick" });
  }
  expect(state.session.fullHand.status).toBe("complete");
  expect(state.example).toMatchObject({ action: "avoid", trickNumber: 11, played: { id: "JH" }, alternative: { id: "5H" } });
  const replay = transitionHeartsGuidedSession(state, { type: "replay" });
  expect(replay.example).toBeNull();
  expect(replay.session.fullHand).toEqual(firstHand);
});

test("review handles every winning seat and final-trick wording", () => {
  for (const seats of [["You", "Left", "Tutor", "Right"], ["Left", "Tutor", "Right", "You"],
    ["Tutor", "Right", "You", "Left"], ["Right", "You", "Left", "Tutor"]] as Seat[][]) {
    const completed = trick(["AD", "2D", "4D", "3D"], seats);
    const review = heartsGuidedReview(completed)!;
    expect(review.winning).toContain("A♦");
    expect(review.next).toBe(`${({ Tutor: "North", Right: "East", You: "You", Left: "West" })[seats[0]]} ${seats[0] === "You" ? "lead" : "leads"} next.`);
    if (seats[0] === "You") expect(review.choice).toContain("You led A♦");
    expect(heartsGuidedReview(completed, true)!.next).not.toContain("next");
  }
});

test("every Hearts activity has a distinct takeaway without claiming mastery", () => {
  const actions = ["object", "first", "queen", "avoid", "pass", "break", "moon", "score"];
  expect(new Set(actions.map(action => heartsLessonTakeaway(action, true))).size).toBe(actions.length);
  for (const action of actions) {
    expect(heartsLessonTakeaway(action, true)).not.toMatch(/mastered|expert|independently/i);
    expect(heartsLessonTakeaway(action, false)).toContain("Remember:");
  }
});

test("guided recap selects actual queen, heart and void moments in chronological order", () => {
  const tricks = [trick(["2C", "KC", "AC", "4C"]), trick(["2S", "QS", "3S", "AS"]),
    trick(["3D", "KD", "4C", "AD"]), trick(["2H", "3H", "4H", "AH"])];
  const before = JSON.stringify(tricks);
  const recap = heartsLearningRecap(tricks);
  expect(recap.map(moment => moment.number)).toEqual([2, 3, 4]);
  expect(recap[0].facts).toMatchObject({ queen: true, points: 13, winner: { seat: "Left" } });
  expect(recap[1].facts).toMatchObject({ followedSuit: false, playerLed: false, points: 0 });
  expect(recap[2].facts).toMatchObject({ hearts: 4, points: 4 });
  expect(JSON.stringify(tricks)).toBe(before);
  expect(recap.every(moment => moment.trick === tricks[moment.number - 1])).toBe(true);
});

test("recap merges overlapping moments and never invents a void discard", () => {
  const combined = trick(["9C", "QS", "AH", "KC"]);
  expect(heartsLearningRecap([combined])).toHaveLength(1);
  const followed = heartsLearningRecap([trick(["2S", "QS", "3S", "AS"]), trick(["2H", "3H", "4H", "AH"])]);
  expect(followed).toHaveLength(2);
  expect(followed.every(moment => moment.facts.followedSuit)).toBe(true);
  expect(heartsLearningRecap([])).toEqual([]);
  expect(heartsLearningRecap([trick(["2C", "KC", "AC", "4C"])])).toEqual([]);
});

test("passing explains retained spades, low exits and provisional suit gaps without grading the pass", () => {
  const hand = trick(["QS", "AS", "2S", "3C"]).cards.map(play => play.card);
  const before = JSON.stringify(hand);
  const exposed = heartsLearningPass(hand, ["2S"]);
  expect(exposed.highSpades.map(card => card.id)).toEqual(["QS", "AS"]);
  expect(exposed.lowerSpades).toEqual([]);
  expect(heartsPassGuidance(hand, ["2S"]).explanation).toContain("without lower spades");
  const cleared = heartsPassGuidance(hand, ["QS", "AS", "2S"]);
  expect(cleared.explanation).toContain("received cards may fill the gap again");
  expect(cleared.explanation).toContain("1 low non-heart card");
  expect(cleared.reminder).toContain("no single forced pass");
  expect(heartsPassGuidance(hand, ["unknown", "unknown"]).selection).toContain("Choose three");
  expect(JSON.stringify(hand)).toBe(before);
});

test("the guided first trick explains the penalty-card exception only when it applies", () => {
  const hand = heartsHandEngine.start({ seed: 42 });
  const { cards } = trick(["2C", "QS", "AH", "KC"]);
  const position = { ...hand, trickNumber: 1, currentTrick: cards.slice(0, 1),
    playerHand: [cards[1].card, cards[2].card], legalCardIds: ["QS", "AH"] };
  expect(heartsGuidance(position).rule).toContain("only penalty cards");
  const safe = trick(["2D", "3D", "4D", "5D"]).cards[0].card;
  expect(heartsGuidance({ ...position, playerHand: [...position.playerHand, safe], legalCardIds: [safe.id] }).rule)
    .toContain("neither a heart nor Q♠");
});

test("selected cards explain provisional winners, actual last-seat winners and contributed points", () => {
  const hand = heartsHandEngine.start({ seed: 42 });
  const cards = trick(["9C", "QS", "AH", "KC"]).cards;
  const position = { ...hand, trickNumber: 5, currentTrick: cards.slice(0, 2),
    playerHand: [cards[2].card, cards[3].card], legalCardIds: ["KC"] };
  expect(heartsLearningSelection(position, "AH")).toBeNull();
  expect(heartsLearningSelection(position, "unknown")).toBeNull();
  expect(heartsLearningSelection(position, "KC")).toMatchObject({ points: 13, last: false, winner: { seat: "You" } });
  const preview = heartsGuidance(position, "KC");
  expect(preview.tip).toContain("would be winning");
  expect(preview.tip).toContain("13 points");
  expect(preview.tip).toContain("Later players can change");
  const last = { ...position, currentTrick: [cards[0], cards[1], { seat: "Right" as const, card: cards[3].card }],
    playerHand: [cards[2].card], legalCardIds: ["AH"] };
  expect(heartsLearningSelection(last, "AH")).toMatchObject({ contributedPoints: 1, points: 14, last: true });
  const discard = heartsGuidance(last, "AH");
  expect(discard.tip).toContain("cannot win");
  expect(discard.tip).toContain("Its 1 point goes to East");
  expect(discard.tip).not.toContain("Later players");
  expect(heartsGuidance({ ...last, hands: [[], [], [], []] }, "AH")).toEqual(discard);
});

test("leading and ducking advice does not promise a safe result from unfinished tricks", () => {
  const hand = heartsHandEngine.start({ seed: 42 });
  const cards = trick(["AC", "QS", "3C", "4C"]).cards;
  const position = { ...hand, trickNumber: 6, playerHand: [cards[2].card], legalCardIds: ["3C"] };
  expect(heartsGuidance({ ...position, currentTrick: [] }, "3C").tip).toContain("cannot guarantee who wins");
  const duck = heartsGuidance({ ...position, currentTrick: cards.slice(0, 2) }, "3C");
  expect(duck.tip).toContain("stays below A♣");
  expect(duck.tip).toContain("would take the 13 points");
  expect(duck.tip).toContain("Later players");
});

test("post-trick explanations connect the choice to points without inventing an alternative", () => {
  const offSuit = heartsGuidedReview(trick(["9C", "QS", "AH", "KC"]))!;
  expect(offSuit.choice).toContain("Its 1 point went to West, not you");
  const duck = heartsGuidedReview(trick(["AS", "QS", "3S", "4S"]))!;
  expect(duck.choice).toContain("leaving the points and the next lead with North");
  const lead = heartsGuidedReview(trick(["AC", "2C", "4C", "3C"], ["You", "Left", "Tutor", "Right"]))!;
  expect(lead.choice).toContain("without a penalty");
});

test("recommendations refer to public hand events, not a mastery or mistake verdict", () => {
  const queen = trick(["3S", "4S", "AS", "QS"]);
  expect(heartsLearningRecommendation([queen])).toBe("queen");
  expect(heartsGuidedRecommendation([queen])?.summary).toContain("does not by itself mean you played badly");
  expect(heartsLearningRecommendation([trick(["3H", "4H", "AH", "KH"])])).toBe("avoid");
  expect(heartsLearningRecommendation([trick(["2C", "KC", "3D", "AC"])])).toBeNull();
  expect(heartsLearningRecommendation([trick(["2C", "KC", "AC", "4C"])])).toBeNull();
  expect(heartsGuidedRecommendation([trick(["9C", "QS", "AH", "KC"])])).toBeUndefined();
  const moon = [queen, trick(["2H", "3H", "AH", "4H"]), trick(["5H", "6H", "KH", "7H"]),
    trick(["8H", "9H", "QH", "10H"]), trick(["2C", "3C", "AC", "JH"])];
  expect(heartsLearningRecommendation(moon)).toBe("moon");
  const opponentMoon = moon.map(({ cards }) => trick(cards.map(play => play.card.id), ["Tutor", "Right", "Left", "You"]));
  expect(heartsLearningRecommendation(opponentMoon)).toBe("moon");
  expect(heartsLearningRecommendation([])).toBeNull();
});
