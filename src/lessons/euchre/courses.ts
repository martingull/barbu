import { euchreTopics } from "../../games/euchre";
import { euchreCards, euchreHasInteractiveExample } from "./exercises";
import type { CourseContent } from "../courseTypes";

const content = {
  "first-trick": { heading: "One card each makes a trick.", body: "You are South, partnered with North against East and West. Each player has five cards from a 24-card pack: 9, 10, jack, queen, king and ace in each suit. Your side tries to win at least three of the five tricks when it chooses trump.",
    points: ["Play clockwise: the leader puts down one card, then each other player adds one. These four cards are one trick. Its winner leads the next trick.", "Follow the suit of the first card if you can. Without trump in the trick, the highest card in that led suit wins: ace, king, queen, jack, ten, nine.", "Trump is the suit chosen before play. Any trump beats a non-trump; if several trumps are played, the highest trump wins. Cards themselves have no point values here."],
    cards: "9C KC AC QC", example: "Clubs were led and no trump was played. A♣ wins this whole trick, including all four cards. That is one trick for its partnership; the cards have no individual point values.",
    review: "Read the first suit, check for trump, then find the winning card. A new hand has five tricks; match points are counted afterwards." },
  bowers: { heading: "Two jacks lead the trump suit.", body: "Euchre counts tricks, not card points. The two highest trumps are the bowers: the jack of trump, then the other jack of the same colour. Hearts pair with diamonds; clubs pair with spades.",
    points: ["Trump ranks right bower, left bower, ace, king, queen, ten, nine.", "The left bower belongs to trump for following suit and winning tricks.", "Ordinary suits rank ace, king, queen, jack, ten, nine; one jack has moved to trump."],
    cards: "JH JD AH KH 9H", example: "Hearts are trump. J♥ is the right bower; J♦ is the left bower and counts as a heart. Both outrank A♥.", review: "Read trump first. A jack's effective suit can differ from the symbol printed on it." },
  follow: { heading: "Follow the effective suit.", body: "You must follow the led suit when you can. Treat the left bower as a trump card, including when it is the opening lead.",
    points: ["If you hold only the left bower in trump, it must follow a trump lead.", "The left bower cannot follow its old printed suit.", "When void (holding no cards of the effective led suit), you may trump or discard. You do not have to beat a trump already played."],
    cards: "JD 9D AH AC KS", example: "Hearts are trump. On a diamond lead, 9♦ follows but J♦ does not: J♦ is a heart. On a heart lead, either J♦ or A♥ follows.", review: "Check legality before deciding whether to win, duck or trump." },
  order: { heading: "Calling promises three tricks.", body: "In round one, each player may accept the upcard's suit or pass. The caller's partnership becomes the makers and aims for three of five tricks.",
    points: ["After five cards each, one unused card is turned face up: the upcard. Its suit is the only suit available in the first calling round.", "The dealer picks up the ordered card, then discards one face down to keep five.", "The dealer's partner may order up without being forced to go alone in this North American profile.", "Bowers, trump length and outside aces support a call. Recommendations are heuristics, not guarantees."],
    cards: "JH JD AH AC 9S", example: "With hearts offered, both bowers, A♥ and an outside ace give visible control. If you are dealer, consider the upcard and the discard you would make.", review: "Base a call on your own cards and the public upcard. Keep control when discarding." },
  second: { heading: "Three suits remain available.", body: "If all four players pass the upcard, a second round begins left of dealer. Any suit except the rejected one may be named.",
    points: ["Calling stops as soon as someone names trump.", "A second-round call does not give the dealer the upcard.", "Everyone may pass again. Eight passes means no score and a new deal by the next dealer."],
    cards: "JS JC AS 9H 10D", example: "If hearts were turned down, this hand can call spades. J♠ and J♣ are its bowers. Hearts are unavailable, even if you would prefer them.", review: "Do not carry the upcard suit into round two. Compare the remaining suits or pass." },
  hand: { heading: "The call sets up the first trick.", body: "Calling begins left of dealer and stops at the first accepted suit. In this linked hand you are dealer. West orders up the upcard: you pick it up even though West, not you, called trump.",
    points: ["The caller's side is the makers; the other partnership defends. An order-up gives the dealer six cards, followed by one private discard back to five.", "The player left of dealer opens, not necessarily the caller. With South dealing, West leads, then North, East and South play clockwise.", "Your chosen discard changes the cards available for that first trick. Follow suit if possible; its winner opens the next trick. After five tricks, score the hand and pass the deal clockwise."],
    cards: "9C 10C QC KC AC", example: "As dealer, South keeps five after discarding. West opens. South acts last and can see whether North is winning before choosing a legal card.",
    review: "Order-up → dealer pickup → private discard → opening lead → five tricks → hand score. In round two the dealer never picks up the rejected upcard." },
  partner: { heading: "Your partnership takes the trick.", body: "North is your partner. A trick North wins is just as useful as one you win, so do not spend an extra winner to beat a secure partner.",
    points: ["Follow suit even when your partner is winning.", "When you play last, you can see whether a partner's winner is secure.", "Earlier in the trick, opponents still have a turn. Use played-card memory, not knowledge of hidden hands."],
    cards: "JH JD 9H AC KS", example: "If North's right bower is winning and you must follow trump, play your lowest suitable trump rather than spending the left bower.", review: "Secure the tricks your side needs; preserve useful cards for the ones still to come." },
  alone: { heading: "Go alone for a possible sweep, not an extra made-call point.", body: "Only the caller can choose Alone, at the same time as naming trump. Their partner sits out with cards concealed. The other three players play one card each per trick.",
    points: ["With Partner, North can cover weaknesses. Alone removes that help, so strong trump control and outside winners matter.", "Five tricks alone earn 4 points. Three or four tricks alone still earn only 1, just as making a normal call does.", "Failing to win three gives the defenders 2 points, even against a lone caller. The conservative recommendation is not a guarantee of the unseen deal."],
    cards: "JH JD AH KH QH", example: "Both bowers and the next three highest trumps provide a strong five-trick plan. A weak off-suit card makes that sweep less secure; keeping North's help can be sensible.",
    review: "Ask whether the whole hand can support a sweep. Do not confuse winning three tricks with earning the four-point lone-hand bonus." },
  "win-enough": { heading: "Keep the next winner in your hand.", body: "When you play last, compare legal winners. The lowest winning card takes the same trick as a higher one.",
    points: ["Follow the effective suit, remembering that the left bower belongs to trump.", "A lower trump can beat a weaker trump while preserving the bowers.", "When your partner already wins, do not spend another winner just to take the lead."],
    cards: "QH AH JD JH", example: "Hearts are trump and Q♥ is winning. You play last with A♥ and both bowers. A♥ wins; keep the bowers for later.", review: "Winning with enough keeps options open for the three-trick target." },
  score: { heading: "Make three, sweep five, or get euchred.", body: "The makers score for meeting their promise. If they fail to take three tricks, the defenders earn two points instead.",
    points: ["Makers take three or four: 1 point. All five with partner: 2 points.", "Only the caller may go alone. Their partner sits out. All five alone: 4 points; three or four alone still earns only 1.", "A failed lone hand still gives defenders 2, not 4. First partnership to 10 wins after hand settlement."],
    cards: "JS JC AS KS QS", example: "A lone caller sweeping all five scores four. With a partner the same sweep scores two. A single lost trick reduces a made lone hand to one point.", review: "Count maker tricks, whether the caller went alone, and which side receives the points." }
};
export const euchreCourses: CourseContent[] = euchreTopics.map(topic => {
  const copy = content[topic.action], points = copy.points.map((text, index) => ({ marker: String(index + 1), text }));
  return { id: topic.id, pathStepId: topic.id, game: "euchre", contract: "Euchre", title: topic.title,
    practiceTarget: { kind: "practice", game: "euchre", action: topic.action },
    concept: { heading: copy.heading, body: copy.body, points },
    example: { heading: topic.title, body: copy.example, sequence: [{ label: "Notice", text: topic.summary }], ariaLabel: "Euchre example",
      customInteractive: euchreHasInteractiveExample(topic.action),
      tableCards: euchreCards(copy.cards).map(card => ({ seat: "You", card })), pendingBySeat: {} },
    review: { heading: "Bring it to the table", body: copy.review, points } };
});
