import { heartsStrategyTopics, type HeartsStrategyAction } from "../../games/hearts";
import type { CourseContent } from "../courseTypes";
import { heartsStrategySteps } from "./strategy";

const principles: Record<HeartsStrategyAction, [string, string, string]> = {
  "pass-plan": [
    "Pass three cards to remove high-card danger, not just the three highest ranks.",
    "Keep low cards to lose tricks. If you can empty a suit, you may later discard on that suit.",
    "You receive three replacements, so check whether the original plan still works."
  ],
  "spade-safety": [
    "A♠ and K♠ can win a trick containing Q♠, which costs 13 points.",
    "Keep low spades to follow suit below a winner. When playing last, unload Q♠ under a king or ace if a moon is impossible.",
    "Once Q♠ has gone, high spades are less dangerous, but hearts can still be discarded on them."
  ],
  "low-exits": [
    "Follow the led suit when you have it. A card below the winning rank can lose the trick.",
    "When playing last, the highest losing card often keeps more useful low cards for later.",
    "A clean win costs no points but gives you the next lead. When void, consider shedding a dangerous high card."
  ],
  "card-memory": [
    "Remember which high cards have left play. A middle card can become the highest remaining card in its suit.",
    "Hearts has no trump, so the highest remaining card of a suit will win if led.",
    "A player who discarded another suit was void in the led suit. They may discard penalties when that suit is led again."
  ],
  "moon-plan": [
    "A player who takes all 13 hearts and Q♠ scores zero; all three opponents score 26.",
    "When one opponent has every point so far, taking even one heart can stop their moon.",
    "As soon as two players have points, a moon is impossible. Return to ordinary avoidance."
  ],
  "match-pressure": [
    "Hearts is played to 100 points. Only after the full hand is settled does the match end, and the lowest score wins.",
    "Combine previous match scores with the captured points. Sending a penalty to a high-scoring opponent can end the match in your favour.",
    "Apply the moon rule before comparing totals. Raw captured points are not always the final score."
  ]
};

export const heartsStrategyTakeaways = Object.fromEntries(heartsStrategyTopics.map(topic => [topic.action, principles[topic.action][1]]));

export const heartsStrategyCourses: CourseContent[] = heartsStrategyTopics.map(topic => {
  const { trick, referenceHand, contextSummary } = heartsStrategySteps(topic.action)[0];
  const points = principles[topic.action];
  const chosen = trick.hand.find(card => trick.cardOutcomes?.[card.id] === "good")!;
  return {
    id: topic.id, game: "hearts", pathStepId: topic.id,
    practiceTarget: { kind: "practice", game: "hearts", action: topic.action },
    contract: "Hearts", title: topic.title,
    concept: { heading: topic.title, body: topic.summary, points: points.map((text, index) => ({ marker: String(index + 1), text })) },
    example: {
      heading: "Read the position", body: contextSummary ? `${trick.beforeResult.replace("Above:", "Scores:")} ${contextSummary.map(item => `${item.label} ${item.value}`).join(", ")}.` : trick.beforeResult,
      sequence: [{ label: "Choice", text: trick.playedExplanations?.[chosen.id] ?? trick.afterResult }],
      ariaLabel: `${topic.title} example`,
      tableCards: trick.tableBeforeChoice.length ? trick.tableBeforeChoice : [...(referenceHand?.cards ?? []), chosen].map(card => ({ seat: "You", card })),
      pendingBySeat: trick.tableBeforeChoice.length ? { You: "Your turn" } : {}
    },
    review: { heading: topic.title, body: points[1], points: points.map(text => ({ marker: "OK", text })) }
  };
});
