import type { BridgeAuctionCall } from "../../domain/types";
import { biddingLesson, type BiddingExample } from "./biddingLesson";

export const americanPrinciples = {
  bidding: "With ordinary opening strength, show a five-card major first, even on a balanced 15-17-point hand. Otherwise open 1NT with 15-17 balanced or choose the better minor. A 5-3-3-2 hand is balanced. Some partnerships prefer 1NT with a five-card major; both agreements are valid. Strong balanced openings keep priority.",
  responding: "Opposite a 15-17 1NT, these balanced hands without a four-card major pass with 0-7, invite with 8-9, and bid 3NT with 10+. Shape may suggest Stayman or a transfer instead.",
  support: "A five-card major plus three-card support makes eight trumps. In these balanced examples, raise with 6-10, invite with 11-12, or bid game with 13+ HCP. Four-card support and 13+ uses Jacoby 2NT.",
  rebidding: "After a one-level new-suit response, a balanced 1NT rebid shows 12-14 after a minor opening or 12-17 after a major. A jump to 2NT shows 18-19. Show a major fit first. A non-forcing 1NT response to a major is different: here a balanced opener with 16-18 may invite with 2NT.",
  stayman: "After 1NT, use 2♣ Stayman with 8+ HCP and a four-card major. Opener replies 2♦ without a major, 2♥ with hearts (possibly spades too), otherwise 2♠. Then invite or bid game with a fit.",
  transfers: "After 1NT, 2♦ asks partner to bid hearts and 2♥ asks for spades. A transfer promises five cards in the destination suit, not points. After partner accepts, pass weak hands, invite with 8-9, or choose game with 10+."
};
export type AmericanTopic = keyof typeof americanPrinciples;
type AdditionalTopic = "bidding" | "rebidding" | "stayman" | "transfers";
const history = (calls: string[], dealer = 0): BridgeAuctionCall[] => calls.map((call, i) => ({ seat: (["Tutor", "Right", "You", "Left"] as const)[(dealer + i) % 4], call }));
const response = history(["1NT", "Pass"]);
const rebid = history(["1D", "Pass", "1S", "Pass"], 2);
const majorFirstWhy = (suit: "♥" | "♠") => `Open 1${suit}. This balanced 16-point hand has five ${suit === "♥" ? "hearts" : "spades"}. Show the major so partner can look for an eight-card fit. 1NT is legal and another partnership may prefer it.`;
const examples: Record<AdditionalTopic, BiddingExample[]> = {
  bidding: [
    { title: "Pass a light hand", prompt: "South deals. Which opening describes your strength and shape?", why: "This hand is below opening strength. Pass; you do not have to bid on every deal.",
      options: ["Pass", "1C", "1D", "1NT"], positions: [
        { hand: "3C 5C 10C QC 5D 7D QD AD 7S 9S 2H 3H 10H", call: "Pass" },
        { hand: "AC 2C 5C QD 3D 6D JH 4H 7H 2S 8S 9S 10S", call: "Pass" }] },
    { title: "Show the five-card major", prompt: "South deals with 16 high-card points and a 5-3-3-2 shape. Which opening does this table prefer?",
      why: majorFirstWhy("♥"),
      options: ["Pass", "1H", "1S", "1NT"], positions: [
        { hand: "KS 7S 4S AH QH JH 8H 5H KD 6D 2D KC 3C", call: "1H" },
        { hand: "AC KC AD 8D 3D QH JH 5H QS 6S 2S 3S 4S", call: "1S", why: majorFirstWhy("♠") }] },
    { title: "An ordinary major opening", prompt: "South deals. Which opening describes this hand?", why: "With 13 HCP you have opening strength but fall below the 1NT range. Open the five-card major.",
      options: ["Pass", "1H", "1S", "1NT"], positions: [
        { hand: "AS KS QS 3S 2S AH 4H 7D 6D 5D 8C 6C 2C", call: "1S" },
        { hand: "AH KH QH 3H 2H AS 4S 7D 6D 5D 8C 6C 2C", call: "1H" }] },
    { title: "Four cards are not five", prompt: "South deals. Which opening describes this hand at our table?", why: "There is no five-card major. A four-card major does not qualify for a major opening. This balanced 16-HCP hand opens 1NT.",
      options: ["Pass", "1H", "1S", "1NT"], positions: [
        { hand: "AS QS 8S 3S KH 7H 2H AD JD 9D QC 6C 2C", call: "1NT" },
        { hand: "KS 9S 3S AH QH 7H 2H KD JD 7D KC 6C 2C", call: "1NT" }] },
    { title: "Choose the better minor", prompt: "South deals. No five-card major and fewer than 15 points. What should you open?", why: "With 13 HCP, open the longer minor when there is no five-card major. The better-minor opening leaves room for partner to show a major.",
      options: ["Pass", "1C", "1D", "1NT"], positions: [
        { hand: "AS 9S 3S KH 7H 2H QD JD 8D 4D KC 6C 2C", call: "1D" },
        { hand: "KS 9S 3S AH 7H 2H QD 8D 4D KC JC 6C 2C", call: "1C" }] },
    { title: "Recognise a strong balanced hand", prompt: "South deals. Your hand has a five-card major. Which opening shows its unusually high strength?", why: "With 20-21 HCP and a balanced hand, a strong 2NT opening takes priority. The five-card-major-first agreement applies to ordinary openings, not this strong range.",
      options: ["1H", "1S", "1NT", "2NT"], positions: [
        { hand: "KS 7S 4S AH KH QH JH 5H AD 6D 2D KC 3C", call: "2NT" },
        { hand: "AS KS QS 8S 3S AH QH 2H AD 6D 2D QC 3C", call: "2NT" }] }
  ],
  rebidding: [
    { title: "An opening and a rebid differ", prompt: "You opened 1♦ and North responded 1♠. Both opponents passed. Describe your balanced hand without four spades.", why: "1NT is a balanced rebid showing 12-14 after a minor opening. It is not the 15-17 opening range.", options: ["Pass", "1NT", "2NT", "3NT"], positions: [
      { hand: "AS 9S 3S KH 7H 2H QD JD 8D 4D KC 6C 2C", call: "1NT", calls: rebid },
      { hand: "AS 8S 2S QH 7H 3H AD JD 9D 4D QC 6C 2C", call: "1NT", calls: rebid }] },
    { title: "Show extra strength", prompt: "After opening 1♦ and hearing 1♠, how do you describe this stronger balanced hand?", why: "A jump rebid to 2NT shows 18-19 balanced. Partner evaluates game using that range, not 15-17 or Acol's rebid ranges.", options: ["Pass", "1NT", "2NT", "3NT"], positions: [
      { hand: "AS QS 3S KH 8H 2H AD JD 7D 4D AC 6C 2C", call: "2NT", calls: rebid },
      { hand: "AS KS 3S KH 8H 2H AD JD 7D 4D AC 6C 2C", call: "2NT", calls: rebid }] },
    { title: "Use partner's new range", prompt: "North opened 1♦. You responded 1♥; North rebid 1NT. Both opponents passed. Is game justified?", why: "North's rebid shows 12-14, not an opening 15-17. This hand cannot reach the usual 25-point game guide, so pass.", options: ["Pass", "2NT", "3NT"], positions: [
      { hand: "KS 7S 2S QH 8H 5H 3H JD 9D 4D JC 10C 2C", call: "Pass", calls: history(["1D", "Pass", "1H", "Pass", "1NT", "Pass"]) },
      { hand: "QS 8S 3S KH 9H 5H 2H JD 8D 4D 10C 7C 2C", call: "Pass", calls: history(["1D", "Pass", "1H", "Pass", "1NT", "Pass"]) }] },
    { title: "Describe strength after showing hearts", prompt: "You opened 1♥ and North responded 1♠. With no four-card spade fit, which rebid describes your balanced hand?", why: "Our major-first agreement gives this 1NT rebid a wider 12-17 range. Don't jump to 2NT, which would show 18-19. Repeating hearts would suggest a longer suit.",
      options: ["Pass", "1NT", "2H", "2NT"], positions: [
        { hand: "KS 7S 4S AH QH JH 8H 5H KD 6D 2D KC 3C", call: "1NT", calls: history(["1H", "Pass", "1S", "Pass"], 2) },
        { hand: "KS 7S 4S AH QH JH 8H 5H AD 6D 2D KC 3C", call: "1NT", calls: history(["1H", "Pass", "1S", "Pass"], 2) }] },
    { title: "Allow for the major-first range", prompt: "North opened 1♥, you responded 1♠ and North rebid 1NT. With no heart fit, what should you call?", why: "North may have 12-17 HCP after a major opening. Game is possible but not certain with your 8-9 points. Invite with 2NT rather than treating the rebid as a maximum of 14.",
      options: ["Pass", "2NT", "3NT"], positions: [
        { hand: "KS QS 8S 3S 7H 2H JD 9D 4D QC 8C 6C 2C", call: "2NT", calls: history(["1H", "Pass", "1S", "Pass", "1NT", "Pass"]) },
        { hand: "AS JS 8S 3S 7H 2H QD 9D 4D QC 8C 6C 2C", call: "2NT", calls: history(["1H", "Pass", "1S", "Pass", "1NT", "Pass"]) }] },
    { title: "A non-forcing 1NT response", prompt: "You opened 1♥ and partner responded 1NT. What can you rebid with balanced extra strength?", why: "A 1NT response to a major is non-forcing at this table. With 16-18 balanced we invite with 2NT. Don't rebid five hearts as though you had six.",
      options: ["Pass", "2H", "2NT", "3NT"], positions: [
        { hand: "KS 7S 4S AH QH JH 8H 5H KD 6D 2D KC 3C", call: "2NT", calls: history(["1H", "Pass", "1NT", "Pass"], 2) },
        { hand: "QS 7S 4S AH KH JH 8H 5H KD 6D 2D KC 3C", call: "2NT", calls: history(["1H", "Pass", "1NT", "Pass"], 2) }] }
  ],
  stayman: [
    { title: "Ask about a major", prompt: "Partner opens 1NT. With four spades and invitation strength, choose your enquiry.", why: "2♣ asks about a four-card major. This hand has 8+ HCP, so it can continue if no major fit is found. It does not promise clubs.", options: ["Pass", "2C", "2H", "3NT"], positions: [
      { hand: "KS QS 8S 3S QH 7H 2H JD 9D 4D 10C 6C 2C", call: "2C", calls: response },
      { hand: "AS JS 8S 3S QH 7H 2H JD 9D 4D 10C 6C 2C", call: "2C", calls: response }] },
    { title: "Hearts before spades", prompt: "You opened 1NT and partner asked 2♣. Which major should you show with four of each?", why: "Reply 2♥ with four hearts even when you also have four spades. A 2♠ reply would deny four hearts.", options: ["Pass", "2D", "2H", "2S"], positions: [
      { hand: "AS QS 8S 3S KH QH 5H 2H JD 9D 4D KC 8C", call: "2H", calls: history(["1NT", "Pass", "2C", "Pass"], 2) },
      { hand: "KS QS JS 3S AH QH 5H 2H KD 9D 4D QC 8C", call: "2H", calls: history(["1NT", "Pass", "2C", "Pass"], 2) }] },
    { title: "Choose game with the fit", prompt: "North opened 1NT, you asked 2♣, and North replied 2♥. Choose your contract target.", why: "Partner has four hearts and this hand has four-card support and game values. Choose 4♥, requiring ten tricks.", options: ["Pass", "2NT", "3H", "4H"], positions: [
      { hand: "KS 9S 4S AH 8H 5H 2H QD 7D 3D JC 9C 2C", call: "4H", calls: history(["1NT", "Pass", "2C", "Pass", "2H", "Pass"]) },
      { hand: "AS 9S 4S KH 8H 5H 2H QD 7D 3D JC 9C 2C", call: "4H", calls: history(["1NT", "Pass", "2C", "Pass", "2H", "Pass"]) }] }
  ],
  transfers: [
    { title: "Show hearts indirectly", prompt: "Partner opens 1NT. You have five hearts and a weak hand. Which call asks partner to bid hearts?", why: "2♦ transfers to hearts. Partner will bid hearts, then you can pass this weak hand. A direct 2♥ would instead transfer to spades.", options: ["Pass", "2D", "2H", "2NT"], positions: [
      { hand: "QS 8S 3S KH 9H 7H 5H 2H JD 8D 4D 6C 2C", call: "2D", calls: response },
      { hand: "KS 8S 3S QH 10H 7H 5H 2H JD 8D 4D 6C 2C", call: "2D", calls: response }] },
    { title: "Accept the transfer", prompt: "You opened 1NT. Partner responded 2♥. What are they asking you to do?", why: "2♥ is a transfer to spades, not a heart sign-off. Bid 2♠ even with only two spades; responder has at least five.", options: ["Pass", "2S", "2NT", "3H"], positions: [
      { hand: "AS 3S KH QH 8H AD JD 7D 4D QC 9C 6C 2C", call: "2S", calls: history(["1NT", "Pass", "2H", "Pass"], 2) },
      { hand: "KS 3S AH QH 8H AD JD 7D 4D KC 9C 6C 2C", call: "2S", calls: history(["1NT", "Pass", "2H", "Pass"], 2) }] },
    { title: "Invite after transferring", prompt: "North opened 1NT. Your 2♦ transferred to hearts and North accepted with 2♥. What now with five hearts?", why: "Transfer first, then invite with 2NT on 8-9 HCP and exactly five hearts. Opener can choose notrump or hearts using their strength and support. Do not pass an invitational hand.", options: ["Pass", "2NT", "3NT", "4H"], positions: [
      { hand: "KS 8S 3S QH JH 7H 5H 2H QD 8D 4D 6C 2C", call: "2NT", calls: history(["1NT", "Pass", "2D", "Pass", "2H", "Pass"]) },
      { hand: "AS 8S 3S QH JH 7H 5H 2H QD 8D 4D 6C 2C", call: "2NT", calls: history(["1NT", "Pass", "2D", "Pass", "2H", "Pass"]) }] }
  ]
};
export const americanConventionSteps = (topic: AdditionalTopic) => biddingLesson(topic, "standard-american", americanPrinciples[topic], examples[topic]);
