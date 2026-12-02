import { spadesStrategyTopics } from "../../games/spades";
import { standardDeck } from "../../domain/deck";
import type { Seat } from "../../domain/types";
import type { CourseContent } from "../courseTypes";

type StrategyCopy = Pick<CourseContent, "concept" | "example" | "review">;
function lesson(concept: string, points: string[], example: string, exampleBody: string, takeaway: string): StrategyCopy {
  return {
    concept: { heading: concept, body: points[0], points: points.slice(1).map((text, i) => ({ marker: String(i + 1), text })) },
    example: { heading: example, body: exampleBody, sequence: [], tableCards: [], pendingBySeat: {}, ariaLabel: "Spades strategy example" },
    review: { heading: "Remember this decision", body: takeaway, points: [] }
  };
}

const copy = {
  "bid-risk": lesson("A likely winner is not always a sure book.", [
    "Start with the bid estimate you learned in Count books. Then examine the risk behind that number, especially if considering nil.",
    "A♠ is unbeatable. With it, nil cannot succeed under the standard 52-card rules.",
    "Several small spades can become winners as other players run out of trump. A short suit with a high card can also be hard to escape.",
    "A side-suit ace can be trumped; a king with smaller cards in its suit is less exposed to an ace lead than a lone king. Neither guarantees a book.",
    "A void (no cards in a suit) can give a small spade a chance to win, but do not count a guaranteed extra book: another player could overtrump."
  ], "A singleton king can be a trap.", "You hold K♣ alone, but K♥ with 2♥ and 8♥. If an opponent leads A♣, you must lose K♣. If A♥ is led, you can follow low and keep your king. For nil the lone high club is dangerous too: a low club lead could force you to win.", "Bid from the hand you actually see. Treat the estimate as a guide, and look separately at chances of winning and chances of being forced to win."),
  "bid-pressure": lesson("There are only thirteen books to share.", [
    "After bids are announced, add yours to your partner's and compare with the opposing partnership's target. A set is a missed positive bid.",
    "Total above 13: at least one partnership must be set. You may need to fight for every likely winner.",
    "Total of 13: both sides can make exactly, but any extra book for one side sets the other.",
    "Total below 13: if both make, some books become bags. Do not assume either side will make. A nil adds zero to its side's book target and has its own promise."
  ], "Your side bids six; theirs bids eight.", "Fourteen books are promised, but thirteen will be played. Even a one-book shortfall loses the whole positive bid's value. The total reveals pressure, not who will fail. Do not change a locked bid.", "Use the other bids as public information for your play plan, not as proof of hidden cards or a rule forcing the bids to total thirteen."),
  counting: lesson("Public card history can turn a modest card into a winner.", [
    "Remember the cards you have already seen in tricks. There are thirteen spades, including your own. A card already played cannot appear again.",
    "If all higher spades have been played, your highest remaining spade wins a legal lead. This is sometimes called a boss card.",
    "If a player discards on a club lead, they have shown a club void. A later club lead gives them a chance to trump, if they have trump left.",
    "You can remove an outstanding spade by leading a higher trump. Do not assume who holds an unseen card."
  ], "Your queen becomes the top spade.", "A♠ and K♠ were played earlier. You hold Q♠ and a few plain-suit cards. Spades are broken, and you need a book. Leading the queen now guarantees a winner because no higher spade remains.", "Keep track of top remaining cards, trump length and observed voids. Use what you know, and distinguish it from what you merely suspect."),
  "cover-nil": lesson("Your partner's zero bid changes your priorities.", [
    "If Barbu bid nil, he must lose every trick. His success is worth 100 points, separately from your positive bid. Protecting it is called covering nil.",
    "When you play last and partner is winning, beat his card if you legally can.",
    "If an opponent already beats the nil player's card, you do not need to overtake just to protect nil. Keep a strong cover card for later if your bid allows.",
    "If partner is winning with a spade and you are void in the led suit, a higher spade can cover him. Follow suit still comes first."
  ], "Take a dangerous trick away from Barbu.", "Left leads 5♦, Barbu plays J♦ and Right plays 8♦. Barbu bid nil. You hold K♦ and 2♦. Play K♦: the king keeps his nil safe, and your own book counts toward the positive bid. Playing low would break his nil.", "Protect an intact nil, but do not spend your high cards when another player has already covered it. After nil fails, return to the positive bid."),
  "attack-nil": lesson("An opposing nil is another way to gain a scoring advantage.", [
    "An opponent who bids nil loses 100 points if they win any trick instead of gaining 100. Their teammate may try to cover them.",
    "When you play last and the nil bidder is winning, duck below that card if your partnership can afford to lose.",
    "When void, discard a plain-suit card rather than trumping a winning nil card. An unnecessary overtake can save the other side's nil.",
    "If your own bid is in danger, compare the competing goals. After an opposing nil fails once, there is no extra nil penalty for another trick."
  ], "Leave an opposing nil ahead.", "Your side has made its bid. Right bid nil and is winning with J♣; you play last with A♣ and 2♣. Play the two. Right gets the unwanted book, failing nil. The ace would take that book away from Right.", "Attack intact nil when your side can afford it. Once nil is broken, focus on the remaining positive contracts and bags."),
  "match-plan": lesson("Winning more tricks is not always the best scoring decision.", [
    "You have learned how to count actual books, contract points, nil and bags. Now compare the results for both partnerships when there is a choice.",
    "Making your own bid can be worth much more than giving away a trick. Setting the opposing bid can also be worth an extra bag.",
    "If both bids are safe, an extra book may hurt, especially with nine bags already carried. Ten bags cost 100 points.",
    "Compare the score difference earned by the two sides. In a real match, also consider the current scores and the 500-point finish."
  ], "One bag can set the other side.", "We bid 5 and took 5; they bid 8 and took 7. One book remains, no nils or carried bags. Winning it scores +51 for us and -80 for them. Losing it scores +50 and +80. Taking the bag improves the score difference by 161 points.", "First secure your bid and consider nil. Then weigh setting opponents against bags and the match score; there is no universal rule to stop winning.")
} satisfies Record<typeof spadesStrategyTopics[number]["action"], StrategyCopy>;

const examples: Partial<Record<typeof spadesStrategyTopics[number]["action"], { ids: string; trick?: boolean; note: string }>> = {
  "bid-risk": { ids: "KC KH 2H 8H", note: "The heart king has lower cards in its suit; the club king does not." },
  counting: { ids: "QS 3H 6D", note: "A♠ and K♠ have been played. Q♠ is now the highest trump." },
  "cover-nil": { ids: "5D JD 8D KD", trick: true, note: "You win with K♦ instead of Barbu. His nil remains intact." },
  "attack-nil": { ids: "6C 8C JC 2C", trick: true, note: "Right wins with J♣ and breaks nil. You saved your ace." }
};

export const spadesStrategyCourses: CourseContent[] = spadesStrategyTopics.map(topic => {
  const material = copy[topic.action], example = examples[topic.action];
  return { id: topic.id, pathStepId: topic.id, game: "spades", contract: "Spades", title: topic.title,
    practiceTarget: { kind: "practice", game: "spades", action: topic.action }, ...material,
    example: { ...material.example, ariaLabel: `${topic.title} example`,
      tableCards: example ? example.ids.split(" ").map((id, i) => ({ card: standardDeck().find(card => card.id === id)!, seat: example.trick ? (["Left", "Tutor", "Right", "You"] as Seat[])[i] : "You" })) : [],
      sequence: example ? [{ label: "Notice", text: example.note }] : [] }
  };
});
