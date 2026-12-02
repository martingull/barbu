import { whistStrategyTopics } from "../../games/whist";
import { whistStrategyPrinciples, whistStrategySteps } from "./strategy";
import type { CourseContent } from "../courseTypes";

const copy = {
  "seat-order": {
    heading: "Your seat changes the information you have.",
    body: "Second hand plays just after the leader. Partner and another opponent have yet to play. Fourth hand, also called last hand, sees all three other cards.",
    points: ["Follow suit first. Second hand often saves high cards, letting partner help.",
      "Covering an honour may force out a higher honour or win. It is not a compulsory play.",
      "Playing last, take an opponent's winner with the cheapest sufficient card, or leave a secure winner with Barbu."],
    example: "Right leads 6♣ and you hold 2♣ and K♣. Playing low keeps your king for later; you do not yet know what Barbu or Left will play."
  },
  winners: {
    heading: "A small card can become high later.",
    body: "Remember which high cards have already appeared. When the higher cards have been played, a card is promoted. A master card is the highest remaining card of its suit.",
    points: ["Compare only the ranks still unaccounted for. Cards already played cannot return.",
      "Two touching high cards can be equivalent against outside cards. Use the cheaper one when the plan calls for retaining strength.",
      "A master trump cannot be beaten. A plain-suit master can still lose to a trump."],
    example: "A♣, K♣ and Q♣ are gone. Your J♣ now beats every remaining club, though a heart can trump it when hearts are trump."
  },
  "trump-control": {
    heading: "Decide what your trumps are for.",
    body: "Leading trump makes players follow it whenever they have it. Removing opposing trumps can protect long plain-suit winners. Do not spend your only trump without considering what it could do later.",
    points: ["Keep track of how many of the thirteen trumps remain outside your hand.",
      "High trumps can draw opposing trumps before you develop a strong plain suit.",
      "If no other player has a trump, a promoted plain-suit winner is safe from ruffs. Drawing trump is no longer needed."],
    example: "Hold A♠, K♠, 9♠ and high hearts, with spades trump. Left's exposed 4♠ is still unplayed. A top trump wins and forces Left to follow, but it might not remove every opposing trump."
  },
  discard: {
    heading: "Discard with the next trick in mind.",
    body: "When you cannot follow the led suit, you may play any card. A discard can keep your trumps, high cards and long suits available for later tricks.",
    points: ["Do not trump a secure partner winner just to take the trick yourself.",
      "Keep cards that can win or help establish a long suit.",
      "Discarding your only card of a suit creates a void. You may trump a later lead of that suit, if you choose."],
    example: "Clubs were led and Barbu holds the winning A♣. You have no club, but hold A♥, 2♦ and 4♠ (trump). Discard 2♦, preserving both useful cards."
  },
  "game-pressure": {
    heading: "Know how many tricks your side needs.",
    body: "Your game score carries forward from earlier deals. Each trick above six contributes one point, and five points wins a game. A rubber is the first side to win two games.",
    points: ["If you start a hand with one point, ten tricks earn the four more needed to win the game.",
      "Winning enough extra tricks can guarantee the target before the last trick, but play all thirteen before settling.",
      "When opponents are close to five, try to deny the tricks they need. Keep track of the actual partnership score rather than personal tricks."],
    example: "You have one game point and nine tricks with two tricks left. Winning the twelfth guarantees at least four hand points, bringing the total to at least five after settlement."
  }
};

export const whistStrategyCourses: CourseContent[] = whistStrategyTopics.map(topic => {
  const lesson = copy[topic.action], first = whistStrategySteps(topic.action)[0];
  const points = lesson.points.map((text, index) => ({ marker: String(index + 1), text }));
  const lead = first.trick.hand.find(card => first.trick.cardOutcomes[card.id] === "good")!;
  return { id: topic.id, game: "whist", pathStepId: topic.id,
    practiceTarget: { kind: "practice", game: "whist", action: topic.action }, contract: "Whist", title: topic.title,
    concept: { heading: lesson.heading, body: lesson.body, points },
    example: { heading: topic.title, body: lesson.example, sequence: [{ label: "Notice", text: topic.summary }],
      ariaLabel: "Whist strategy example",
      tableCards: first.trick.tableBeforeChoice.length ? first.trick.tableBeforeChoice : [{ seat: "You", card: lead }],
      pendingBySeat: first.trick.tableBeforeChoice.length ? first.trick.pendingBySeat : { Left: "plays next" } },
    review: { heading: "Bring it to the table", body: whistStrategyPrinciples[topic.action], points } };
});
