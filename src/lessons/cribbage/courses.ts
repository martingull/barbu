import { cribbageTopics } from "../../games/cribbage";
import { cribbageLearningSteps, cribbageExplanation, cribbageHasInteractiveExample } from "./exercises";
import { cribbageCards } from "../../domain/cribbage";
import type { CourseContent } from "../courseTypes";

export const cribbageCourses: CourseContent[] = cribbageTopics.map(topic => {
  const question = cribbageLearningSteps(topic.action)[0].question;
  const ids = question.kind === "peg" ? [...question.run, question.card] : question.kind === "peg-choice" ? [...question.run, ...question.hand] : question.kind === "count" ? [...question.hand, question.starter] : question.hand;
  return {
  id: `${topic.id}-course`, game: "cribbage", pathStepId: topic.id, practiceTarget: { kind: "practice", game: "cribbage", action: topic.action },
  contract: "Cribbage", title: topic.title,
  concept: topic.action === "values" ? {
    heading: "Two ways to score in one deal",
    body: "You and Barbu race to 121 points with a standard 52-card pack. There are no partnerships or trumps. Each receives six cards, keeps four and gives two to the dealer's extra hand, the crib.",
    points: [
      { marker: "Starter", text: "After both discards, one separate card is turned up. It is not played in pegging; it joins each four-card hand and the crib when counting. A jack starter gives the dealer 2 for heels immediately." },
      { marker: "Peg", text: "Non-dealer plays first. Take turns adding card values to a running count of at most 31. Ace adds 1, numbers their number and picture cards 10. Score combinations as they appear; suits do not restrict play." },
      { marker: "Count", text: "After all eight kept cards are played, count non-dealer's hand, dealer's hand, then dealer's crib. The same starter joins each. Played cards still count in their original hand. Dealer alternates next deal; reaching 121 ends the game immediately." }
    ]
  } : topic.action === "keep-choice" ? {
    heading: "Keep four cards with scoring potential",
    body: "Compare the points the four cards could score with every possible starter. The starter is not known when you choose.",
    points: [
      { marker: "Pairs", text: "Retain pairs and cards that can make several fifteens or repeated runs." },
      { marker: "Estimate", text: "Exclude the six known cards and count the kept four with each of the 46 possible starters. The average compares their hand-scoring potential." },
      { marker: "Trade-off", text: "This estimate excludes the crib and pegging. A different discard can make sense depending on who deals and the match score." }
    ]
  } : topic.action === "peg-choice" ? {
    heading: "Choose your scoring play",
    body: "Compare the legal cards in your remaining hand against the current count and the most recent cards.",
    points: [
      { marker: "Legal", text: "Do not pass 31. A card that does not fit is not an option." },
      { marker: "Compare", text: "Look for fifteens, 31, pairs and runs. Some plays score more immediate points than others." },
      { marker: "Later", text: "Immediate points are not a prediction of what Barbu will play. Go and the last-card point depend on the actual remaining cards." }
    ]
  } : topic.action === "pegging" ? {
    heading: "The count is not your score",
    body: "Pegging means earning points as you play cards. Keep two numbers separate: the running count and your score.",
    points: [
      { marker: "Values", text: "Ace adds 1; 2 to 10 add their number; jack, queen and king add 10. Suits do not affect this addition." },
      { marker: "Count", text: "A ten followed by a five gives 10 + 5 = 15. This is the running count, not 15 points earned. Never let the count exceed 31." },
      { marker: "Score", text: "Making exactly 15 or 31 earns 2 points. A pair earns 2; a run of at least three consecutive ranks earns 1 per card. Keep the count and your score separate." }
    ]
  } : topic.action === "discard" ? {
    heading: "Keep four; give two to the dealer",
    body: "Both players contribute two face-down cards to the crib. The dealer owns all four and scores them after the two ordinary hands.",
    points: [
      { marker: "Keep", text: "Pairs, neighbouring ranks and cards adding to fifteen can help your four kept cards. The starter is unknown when you choose." },
      { marker: "Crib", text: "Your own crib may benefit from useful discards. When Barbu deals, those same cards can help Barbu. Do not expect the two other crib cards to be favourable." },
      { marker: "Play", text: "Your kept cards serve twice: first for pegging, then for hand counting with the starter. The suggested discard is an estimate, not the only legal choice." }
    ]
  } : topic.action === "go" ? {
    heading: "Go means no card fits under 31",
    body: "If you cannot add a card without passing 31, you say go. Barbu handles go automatically, but knowing what it means explains why a player may play twice.",
    points: [
      { marker: "Continue", text: "The other player continues while cards fit. Only when neither can add a card does the count end." },
      { marker: "Score", text: "The last player scores 1 for go or the final card of the hand. Making 31 scores 2 instead: never add another last-card point on top." },
      { marker: "Reset", text: "Start again at zero with the other player leading, or the player with cards left. After all eight cards, begin hand counting. Making 15 does not reset the count." }
    ]
  } : {
    heading: topic.action === "crib" ? "The dealer gets one extra hand" : "Count four cards with the starter",
    body: topic.action === "crib" ? "Count non-dealer first, then dealer, then the dealer's four-card crib. Use the same starter for each, but add each score only once."
      : "Pegging points and hand points are separate. Retrieve your four original kept cards and combine them with the starter for counting.",
    points: [
      { marker: "Combinations", text: "Every distinct fifteen scores 2; each equal-rank pair scores 2. A run of three or more neighbouring ranks scores its length, with repeated runs counted separately. Ace is low." },
      { marker: "Suits", text: topic.action === "crib" ? "A crib flush needs all four crib cards AND the starter in one suit: 5 points. Four matching suits alone score nothing in the crib."
        : "Four hand cards of one suit score 4; a matching starter makes 5. A jack in your hand matching the starter's suit adds 1 for nobs." },
      { marker: "121", text: "The crib can also score nobs. Heels was scored when a jack starter appeared, not again here. Stop immediately at 121, even before the later hands are counted." }
    ]
  },
  example: { heading: "At the table", body: `${cribbageExplanation(question)}${question.kind === "count" ? ` The last card shown is the starter: ${question.starter}.` : ""}`, customInteractive: cribbageHasInteractiveExample(topic.action), sequence: topic.action === "pegging" ? [
    { label: "Add", text: "The ten is already down: the count is 10. You play a five, so 10 + 5 = 15." },
    { label: "Check", text: "Your play reached exactly fifteen. That scoring combination earns 2 points." },
    { label: "Peg", text: "Add 2 to your score, not 15. The running count stays at 15 for the next card; it does not restart when you score." }
  ] : topic.action === "keep-choice" ? [
    { label: "Compare", text: "Keep the pair of fives and the neighbouring ranks rather than breaking up the scoring group." },
    { label: "Estimate", text: "Count the four kept cards with every possible starter, not just a lucky draw." }
  ] : topic.action === "peg-choice" ? [
    { label: "Count", text: "The ten is already down; a five takes the count to 15." },
    { label: "Compare", text: "That earns 2 points immediately. A three or king earns none in this position." }
  ] : [
    { label: "Crib", text: "Each player lays away two. The dealer owns all four crib cards." },
    { label: "Pegging", text: "Non-dealer leads. Add values to at most 31 and score combinations as they appear." },
    { label: "Counting", text: "Count non-dealer, dealer, then dealer's crib. Reuse the same starter." }
  ], ariaLabel: "Cribbage worked example", tableCards: cribbageCards(ids).map(card => ({ seat: "You", card })), pendingBySeat: {} },
  review: { heading: topic.title, body: topic.summary, points: [
    { marker: "15", text: "Every combination adding to fifteen scores two. A pegging 31 also scores two." },
    { marker: "A", text: "Ace is low in a run. Court cards count ten but pair only with the same rank." }
  ] }
  };
});
