import { tarotBids, tarotBasicSettlement, tarotCardHalfPoints, tarotContract, tarotDogDiscardCandidates, tarotLegalCalls, tarotTargets, type TarotBid } from "../../domain/tarotContracts";
import { tarotTrickWinner, type TarotPlay } from "../../domain/tarotRules";
import type { TarotCard } from "../../domain/tarotDeck";
import { tarotTopics, type TarotLessonAction } from "../../games/tarot";
import { compassSeatLabels } from "../../presentation/cardDisplay";
import type { CourseContent } from "../courseTypes";
import { hand, trick, type TarotLessonStep } from "./positions";
import { tarotTrumpCourse, tarotTrumpDecisions, tarotWorkedTrick } from "./trumping";

type Line = readonly [label: string, text: string];
type Lesson = {
  course: CourseContent;
  decisions: readonly TarotLessonStep[];
  example?: { kind: "cards"; cards: TarotCard[] } | { kind: "trick"; plays: TarotPlay[] };
};
type Question = Extract<TarotLessonStep, { kind: "question" }>;

function lesson(action: TarotLessonAction, concept: [string, string, readonly Line[]], worked: [string, string, readonly Line[]],
  decisions: readonly TarotLessonStep[], example?: Lesson["example"]): Lesson {
  const { id, title } = tarotTopics[action];
  const points = concept[2].map(([marker, text]) => ({ marker, text }));
  return {
    course: {
      id, game: "tarot", pathStepId: id, practiceTarget: { kind: "practice", game: "tarot", action },
      contract: "French Tarot", title,
      concept: { heading: concept[0], body: concept[1], points },
      example: { heading: worked[0], body: worked[1], sequence: worked[2].map(([label, text]) => ({ label, text })),
        ariaLabel: `Worked example: ${worked[0]}`, tableCards: [], pendingBySeat: {} },
      review: { heading: "Remember the rule", body: concept[0] + ".", points }
    },
    decisions, example
  };
}

function ask(title: string, prompt: string, options: readonly string[], correct: string, explanation: string,
  details: Partial<Pick<Question, "cards" | "trick" | "reason">> = {}): Question {
  return { kind: "question", title, prompt, options, correct, explanation, reason: "rules_check", ...details };
}

function identify(title: string, prompt: string, cards: TarotCard[], correct: TarotCard["id"], explanation: string): TarotLessonStep {
  return { kind: "identify", title, prompt, cards, correct, explanation, reason: "rules_check" };
}

function findWinner(title: string, prompt: string, plays: TarotPlay[], explanation: string): Question {
  return ask(title, prompt, Object.values(compassSeatLabels), compassSeatLabels[tarotTrickWinner(plays)!.seat], explanation,
    { trick: plays, reason: "trick_winner" });
}

function dogQuestion(bid: "Garde sans" | "Garde contre") {
  const correct = tarotContract(bid).dog;
  return ask(bid, "The six cards in the chien stay face down. Whose card points do they count toward?",
    ["Taker", "Defenders", "Nobody"], correct === "taker" ? "Taker" : "Defenders",
    `In ${bid}, the cards are not played. Their points count toward the ${correct}.`);
}

function countPoints(title: string, cards: TarotCard[], options: readonly string[], explanation: string) {
  return ask(title, "How many card points are these worth together?", options,
    String(cards.reduce((total, card) => total + tarotCardHalfPoints(card), 0) / 2), explanation, { cards });
}

function settle(bid: TarotBid, points: number, bouts: 0 | 1 | 2 | 3, options: readonly string[], explanation: string) {
  const { target, taker } = tarotBasicSettlement(bid, points, bouts);
  return ask(bid, `The taker has ${points} card points. The target is ${target}. With no bonuses, what does the taker score?`,
    options, taker > 0 ? `+${taker}` : String(taker), explanation, { reason: "contract_target" });
}

const discardChoices = hand("7C", "KD", "T1", "T12");
const discardable = tarotDogDiscardCandidates([...discardChoices, ...hand("8C", "9C", "QS", "6S", "JH")]);

export const tarotLessons = {
  deck: lesson("deck", ["Three kinds of card", "French Tarot is a card game for four players. The deck has 56 cards in four suits, 21 numbered trumps and one Excuse.", [
    ["Suits", "Clubs (♣), diamonds (♦), hearts (♥) and spades (♠) each have 14 cards. The ace is lowest; king is highest."],
    ["Court", "From low to high: Jack (J), Cavalier (C), Queen (Q), King (K). A Cavalier belongs to its printed suit."],
    ["Trumps", "Look for AT or ATOUT, not a suit symbol. Trump 1 is lowest; trump 21 is highest."],
    ["Excuse", "Look for EX and a star. This is neither a suit card nor a numbered trump."]
  ]], ["Read the corners", "The letter or number and the symbol in the corner tell you which kind of card you are looking at.", [
    ["C♠", "Cavalier of spades. It ranks above J♠ and below Q♠."],
    ["8 AT", "Trump 8. It ranks above trump 7 and below trump 9."],
    ["EX", "The Excuse. The star is not a suit."]
  ]], [
    identify("Find a trump", "Which card is a numbered trump?", hand("7C", "T7", "EX"), "T7", "Trump 7 has the AT mark. The 7 of clubs has a suit, and the star marks the Excuse."),
    identify("Find a Cavalier", "Which spade sits between the jack and queen?", hand("JS", "QS", "CS"), "CS", "The Cavalier is marked C. Within spades: jack, Cavalier, queen."),
    identify("Find the Excuse", "Which card is neither a suited card nor a numbered trump?", hand("T21", "EX", "KH"), "EX", "The Excuse has EX and a star. Even the highest trump, 21, is still a numbered trump.")
  ], { kind: "cards", cards: hand("CS", "T8", "EX") }),

  table: lesson("table", ["One player takes the contract", "A deal is one round of play. Players sit at North, East, South and West; you are South. The player who wins the bidding is the taker. Everyone else defends together for that deal.", [
    ["Deal", "Each player gets 18 cards. Six more go face down in the middle, called the chien (dog)."],
    ["Turns", "Turns go anticlockwise: South, East, North, West, back to South."],
    ["Goal", "The taker tries to collect enough card points. The three defenders work together to stop them."]
  ]], ["East wins the bidding", "A contract is the taker's promise to reach the target in this deal. Partners are not fixed: they depend on who makes that promise.", [
    ["East", "The taker plays alone."], ["Defence", "South, North and West play on the same side."],
    ["Next deal", "Someone else can become the taker, so the teams can change."]
  ]], [
    ask("The six cards", "Four players each have 18 cards. What happens to the six other cards?", ["They form the chien", "North gets them", "They leave the game"], "They form the chien", "Six cards go face down into the chien. They are used according to the winning bid."),
    ask("Your side", "North wins the bidding and becomes the taker. Who is on your side?", ["North", "East only", "East and West"], "East and West", "You are South. East and West defend with you because North is the taker."),
    ask("Next to play", "You're South. After you play, who is next in anticlockwise order?", ["West", "North", "East"], "East", "The order is South, East, North, West, then back to South.")
  ]),

  trick: lesson("trick", ["Four cards make a trick", "One player leads by playing the first card. Each of the other three plays one card in turn. The winner takes the cards for their side and leads the next trick.", [
    ["Opening", "For the first trick, the player to the dealer's right leads. That player is not necessarily the taker."],
    ["Suit", "With no trump played, the highest card of the suit led wins. A high card from a different suit cannot win."],
    ["Trump", "If one or more numbered trumps were played, the highest trump wins instead."],
    ["Hand", "When all 18 cards from each hand have been played, the sides count the points in the cards they collected."]
  ]], ["The first suit matters", "East led diamonds. Only diamonds can win this trick because no trump was played.", [
    ["East", "Leads 8D."], ["North", "Plays QD."], ["West", "Plays KD."], ["South", "Plays 3D. West wins and leads next."]
  ]], [
    ask("The opening lead", "South dealt the cards and North won the bidding. Who leads the first trick?", ["South", "North", "East", "West"], "East", "East sits to South's right. The seat to the dealer's right opens the first trick, even when someone else is the taker."),
    findWinner("A club lead", "East led clubs. Who wins this trick?", trick("JC", "CC", "9C", "AC"), "North's Cavalier ranks above the jack. The ace is the lowest club."),
    findWinner("An off-suit king", "East led spades. Which player takes the trick and leads next?", trick("8S", "KD", "QS", "3S"), "West's queen is the highest spade. North's diamond is not in the led suit."),
    findWinner("Two trumps", "East led hearts. Who wins after two players trump?", trick("QH", "T3", "KH", "T6"), "Trump 6 beats trump 3 and both hearts. South wins and leads next.")
  ], { kind: "trick", plays: trick("8D", "QD", "KD", "3D") }),

  follow: lesson("follow", ["Play the suit that was led", "If East leads a heart and you have a heart, play one. You can play a low heart even if a higher heart is already on the table.", [
    ["First", "Look at the first card: it normally tells you which suit you must follow."],
    ["Still", "Even if someone played a trump after the lead, you must follow the original suit when able."],
    ["No suit", "If you have none of the suit led and no trump, you may discard any card. The next lesson covers what to do when you have a trump."]
  ]], ["A low diamond is legal", "East led diamonds. South has just one diamond, the 2, and must play it instead of any spade.", [
    ["East", "Leads JD."], ["North", "Plays QD."], ["West", "Follows with 9D."], ["South", "Plays 2D. You don't have to beat North's queen."]
  ]], [
    { kind: "play", title: "Play a club", prompt: "East led clubs and a higher club is winning. Which card can you play?", trick: trick("8C", "KC", "6C"), hand: hand("3C", "KS", "QH"), explanation: "The 3 of clubs is your only club. You have to follow clubs, even though the 3 cannot win." },
    { kind: "play", title: "Hearts were led", prompt: "East led hearts. West played trump 9. Which card can South play?", trick: trick("4H", "QH", "T9"), hand: hand("3H", "T13", "QS"), explanation: "East led a heart, and you have one. You must play it even though you hold a trump higher than West's." },
    { kind: "play", title: "No spades", prompt: "East led spades. You have no spade and no trump. Which card can you play?", trick: trick("8S", "KS", "4S"), hand: hand("5H", "9C", "JD"), explanation: "All three cards are legal discards. None can beat a card from the suit that was led." }
  ], { kind: "trick", plays: trick("JD", "QD", "9D", "2D") }),

  trumping: { course: tarotTrumpCourse, decisions: tarotTrumpDecisions, example: { kind: "trick", plays: tarotWorkedTrick } },

  excuse: lesson("excuse", ["A card that lets you sit out a trick", "The Excuse still uses your turn, but you can normally play it even when you have the led suit or can trump. It does not beat another card.", [
    ["Lead", "If the Excuse is played first, the second player sets the suit or leads trump."],
    ["Keep", "Before the last trick, your side usually keeps the Excuse. If the other side wins, replace it with a low-value card from your side's tricks once you have one."],
    ["Last", "In an ordinary last trick, the Excuse goes to the winning side. A slam (winning all 18 tricks) has special rules."]
  ]], ["The Excuse does not lead a suit", "East plays the Excuse. North's diamond is the first card that can set the suit.", [
    ["East", "Plays the Excuse."], ["North", "Leads 9D."], ["West", "Follows with KD."], ["South", "Follows with 2D. West wins."]
  ]], [
    { kind: "play", title: "A free choice", prompt: "East led clubs. You have a club and the Excuse. Choose a legal card.", trick: trick("8C", "JC", "QC"), hand: hand("2C", "EX", "T12"), explanation: "Either your club or the Excuse is legal. Trump 12 is not, because you can follow clubs." },
    { kind: "play", title: "After the Excuse", prompt: "East opened with the Excuse. North played the 9 of diamonds. What can South play?", trick: trick("EX", "9D", "KD"), hand: hand("2D", "T15", "7S"), explanation: "The Excuse sets no suit. North's diamond sets the suit, and you must follow it." },
    ask("Who keeps it?", "Midway through the deal, a defender plays the Excuse and the taker wins the trick. What happens?", ["Defence keeps it and replaces it", "Taker always keeps it", "It leaves the deck"],
      "Defence keeps it and replaces it", "The defenders keep the Excuse and give the taker a low-value card from their own captured cards when available.")
  ], { kind: "trick", plays: trick("EX", "9D", "KD", "2D") }),

  auction: lesson("auction", ["Make one call", "Bidding is how the table picks the taker. Starting to the dealer's right, each player gets one turn. Pass if you don't want to bid, or name a contract higher than any bid already made.", [
    ["Order", "From lowest to highest: Prise, Garde, Garde sans, Garde contre. You may skip a level."],
    ["Taker", "The highest bidder plays alone. The other three defend together."],
    ["All pass", "No one plays that deal. The next dealer deals again."]
  ]], ["Only one call each", "With South dealing, East speaks first. A contract already named cannot be repeated by the next bidder.", [
    ["East", "Calls Prise."], ["North", "Passes."], ["West", "Raises to Garde."], ["South", "Passes. West is the taker."]
  ]], [
    ask("After Garde", "East called Garde. What's the lowest bid North can make to take over?", tarotBids, tarotLegalCalls("Garde")[1],
      "Garde sans is the next bid above Garde. Garde contre is also legal, but it is higher."),
    ask("The last call", "East calls Prise, North passes, West calls Garde, South passes. Who is the taker?", ["East", "North", "West", "South"], "West", "West offered the highest contract. Passes do not replace it."),
    ask("Four passes", "All four players pass. What happens?", ["The next dealer deals", "The dealer must take", "North opens play"], "The next dealer deals", "Without a bid there is no taker or contract. The next dealer starts a fresh deal.")
  ]),

  dog: lesson("dog", ["Six cards, different jobs", "The chien is the six face-down cards set aside in the deal. What happens to it depends on which contract was won.", [
    ["Prise / Garde", "Show the chien to everyone. The taker adds it to their hand, then sets six cards aside face down. These discarded cards count for the taker."],
    ["Keep", "You cannot set aside a king, trump 1, trump 21 or the Excuse. Use other suited cards first. If you must set aside a numbered trump to reach six, show it to the defenders."],
    ["Sans", "The chien stays hidden and unused. Its points count for the taker at the end."],
    ["Contre", "The chien stays hidden and unused. Its points count for the defenders at the end."]
  ]], ["The taker wins with Garde", "South shows the chien, then takes six cards into the hand. South must return to 18 cards before play starts.", [
    ["24 cards", "South temporarily has 18 + 6 cards."], ["Set six aside", "A small club may go aside. A king and trump 1 must stay in the hand."],
    ["18 cards", "South plays the remaining 18. The six set-aside cards are counted with South's captures."]
  ]], [
    identify("Choose a discard", "You have at least six suited cards other than kings. Which of these may you put aside now?",
      discardChoices, discardable[0].id,
      "The 7 of clubs is eligible. The king and trump 1 are protected. You cannot set aside trump 12 when you have enough eligible suited cards."),
    dogQuestion("Garde sans"),
    dogQuestion("Garde contre")
  ], { kind: "cards", cards: hand("7C", "KD", "T1") }),

  points: lesson("points", ["Count cards, not tricks", "The side that wins a trick collects its cards. At the end, add the card values. Winning the most tricks does not guarantee having the most points.", [
    ["4.5", "Each king, trump 1, trump 21 and the Excuse is worth 4.5."],
    ["3.5 / 2.5", "A queen is worth 3.5 and a Cavalier is worth 2.5."],
    ["1.5 / 0.5", "A jack is worth 1.5. All other cards, including the other trumps, are worth 0.5."]
  ]], ["Add a pair", "A queen is worth 3.5. An ordinary trump such as trump 8 is worth 0.5. Together they are worth 4 points.", [
    ["Queen", "3.5 points."], ["Trump 8", "0.5 points, even though it beats the queen in play."], ["Together", "3.5 + 0.5 = 4."]
  ]], [
    countPoints("King and a small card", hand("KH", "2C"), ["4", "4.5", "5"], "King 4.5 + 2 of clubs 0.5 = 5."),
    countPoints("Two court cards", hand("CD", "JS"), ["3", "4", "5"], "Cavalier 2.5 + jack 1.5 = 4."),
    countPoints("Two numbered trumps", hand("T21", "T20"), ["1", "5", "9"], "Trump 21 is special and worth 4.5. Trump 20 is worth 0.5. Total: 5.")
  ], { kind: "cards", cards: hand("QH", "T8") }),

  bouts: lesson("bouts", ["Three cards change the target", "Trump 1 (the Petit), trump 21 and the Excuse are called bouts, also known as oudlers. Each is worth 4.5, but they're also counted separately to set the taker's target.", [
    ["0 bouts", `Need ${tarotTargets[0]} card points.`], ["1 bout", `Need ${tarotTargets[1]} card points.`],
    ["2 bouts", `Need ${tarotTargets[2]} card points.`], ["3 bouts", `Need ${tarotTargets[3]} card points.`]
  ]], ["Count the bouts in the final pile", "South ends with trump 21 and the Excuse, but not trump 1. That's two bouts, so South needs at least 41 card points in total.", [
    ["Two bouts", "Trump 21 and the Excuse lower the target to 41."], ["Petit", "The weakest trump can be captured by the other side. Count what ends up in your pile, not what you were dealt."]
  ]], [
    identify("Which is a bout?", "Only one of these cards lowers the taker's target if the taker collects it. Which one?", hand("KC", "T20", "T1"), "T1", "Trump 1 is the Petit. The king is worth the same card points but is not a bout."),
    ask("One bout", "The taker ended with just the Excuse as a bout. What is the target?", tarotTargets.map(String), String(tarotTargets[1]), "With one bout, the target is 51."),
    ask("Enough to win?", "The taker has 40 card points and all three bouts. Did the taker make the contract?",
      ["Yes, by 4 points", "No, by 1 point", "No, by 11 points"], "Yes, by 4 points", "All three bouts lower the target to 36. 40 minus 36 gives a margin of 4.", { reason: "contract_target" })
  ], { kind: "cards", cards: hand("T21", "EX") }),

  settlement: lesson("settlement", ["From captured cards to the score sheet", "Subtract the target from the taker's card points. A result of zero or higher makes the contract. A negative result means the taker fell short.", [
    ["Base", "Add 25 to the number of points over or short of the target, then multiply by the contract."],
    ["Multiply", "Prise ×1, Garde ×2, Garde sans ×4, Garde contre ×6."],
    ["Pay", "If the taker wins, each defender loses that amount and the taker gains three times it. If the taker fails, reverse the signs."],
    ["Bonus", "This lesson uses whole card-point totals without bonuses. Club deals can add extra points."]
  ]], ["Garde made by 4", "The taker collected 45 card points including two bouts. Two bouts set a target of 41, so the taker made the contract by 4.", [
    ["Margin", "45 − 41 = 4."], ["Each", "(25 + 4) × 2 for Garde = 58."], ["Scores", "Taker +174. Each defender −58. The four scores add up to zero."]
  ]], [
    settle("Prise", 51, 1, ["+25", "+75", "0"], "Exactly meeting the target is a win. Each defender pays 25 × 1; the taker gets 3 × 25 = +75."),
    settle("Garde", 39, 2, ["-54", "-150", "-162"], "The taker is short by 2. Each defender gains (25 + 2) × 2 = 54. The taker loses 3 × 54 = 162."),
    settle("Garde sans", 42, 2, ["+104", "+156", "+312"], "The taker is over by 1. Each defender pays (25 + 1) × 4 = 104. The taker gets 3 × 104 = +312.")
  ])
} satisfies Record<TarotLessonAction, Lesson>;

export function tarotLesson(action: string): Lesson | undefined {
  return Object.hasOwn(tarotLessons, action) ? tarotLessons[action as TarotLessonAction] : undefined;
}
