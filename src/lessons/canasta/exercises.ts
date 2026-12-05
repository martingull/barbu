import { canastaDeck, canastaValue, initialCanastaMinimum, scoreCanastaSide, completedCanastas, canastaSpecial } from "../../domain/canastaRules";
import { canastaPickupBlockReason, createCanastaSession, transitionCanastaSession, type CanastaAction, type CanastaSession } from "../../domain/canastaSession";
import { teachingStages, type Teaching, type FeedbackBreakdown } from "../learningPresentation";
import { canastaMeldDecision, type CanastaMeldGoal } from "../../domain/canastaMeldPreview";
import { canastaObservation } from "../../domain/canastaPolicy";
import { canastaDiscardLearning, canastaDiscardGoalMet, type CanastaDiscardGoal } from "../../domain/canastaLearning";
import { formatCardLabel } from "../../presentation/cardDisplay";

export function canastaCards(ids: string) {
  const deck = canastaDeck(0);
  return ids.split(" ").map(id => {
    const card = deck.find(card => card.id === id);
    if (!card) throw Error(`Unknown Canasta card: ${id}`);
    return card;
  });
}
export type CanastaExercise = { title: string; prompt: string; session: CanastaSession; action?: CanastaAction; explanation: string;
  teaching?: Teaching; followUp?: CanastaExercise; options?: string[];
  discardGoal?: CanastaDiscardGoal;
  strategy?: { goal: CanastaMeldGoal; choices: { id: string; label: string; action: Extract<CanastaAction, { type: "meld" }>; explanation: string }[] } };
function position(ids: string, opened = true, phase: "draw" | "play" = "play") {
  const session = createCanastaSession(3);
  session.hand.hands[0] = canastaCards(ids); session.hand.sides[0].opened = opened; session.hand.phase = phase;
  session.hand.discards = canastaCards("1-KD");
  return session;
}
function meld(title: string, ids: string, rank: string, selected: string, explanation: string): CanastaExercise {
  return { title, session: position(ids), prompt: `Your team has opened. Can you meld the ${rank === "7" ? "sevens and wild" : rank + " group"}?`,
    action: { type: "meld", groups: [{ rank, cardIds: selected.split(" ") }] }, explanation };
}
function pile(title: string, ids: string, pair: string, opened: boolean, explanation: string): CanastaExercise {
  const session = position(ids, opened, "draw"); session.hand.discards = canastaCards("1-5C 1-QH");
  return { title, session, prompt: "A queen tops the discard pile. Can you take the pile with this hand?",
    action: { type: "pickup", pair: pair.split(" "), groups: [] }, explanation };
}
function finish(title: string, count: number, ids: string, explanation: string): CanastaExercise {
  const session = position(ids);
  session.hand.sides[0].melds = ["8", "9"].slice(0, count).map(rank => ({ rank, cards: canastaDeck(0).filter(card => card.rank === rank).slice(0, 7) }));
  return { title, session, prompt: `Your partnership has ${count} completed canasta${count === 1 ? "" : "s"}. Can discarding the king end the hand?`,
    action: { type: "discard", cardId: ids.split(" ")[0] }, explanation };
}
function opening(title: string, score: number, ids: string, groups: string[][]): CanastaExercise {
  const session = position(ids, false); session.scores[0] = score;
  const action: CanastaAction = { type: "meld", groups: groups.map(([rank, ...cardIds]) => ({ rank, cardIds })) };
  const points = groups.flatMap(([, ...ids]) => canastaCards(ids.join(" "))).reduce((sum, card) => sum + canastaValue(card), 0);
  return { title, session, action, prompt: `Can these proposed groups open your partnership at a match score of ${score}?`,
    explanation: `The groups total ${points} points. Your opening minimum is ${initialCanastaMinimum(score)}. Include a natural or wild meld, and keep a legal discard.` };
}
function scoring(title: string, count: number, ids: string, threes: string, options: string[]): CanastaExercise {
  const session = finish(title, count, ids, "").session;
  session.hand.hands[2] = [];
  session.hand.sides[0].threes = threes ? canastaCards(threes) : [];
  const score = scoreCanastaSide(session.hand.sides[0], [session.hand.hands[0], []], false);
  return { title, session, options, prompt: "The stock has ended the hand; nobody went out. Your partner holds no cards. What is your partnership's hand score?",
    explanation: `${score.bonuses} bonuses + ${score.melds} meld values + ${score.threes} for threes - ${score.penalties} penalties - ${score.inHand} held cards = ${score.total}.` };
}
function values(title: string, ids: string, options: string[], explanation: string): CanastaExercise {
  return { title, session: position(ids), options,
    prompt: "Add the point values of the cards shown. What is their total? This is counting practice, not a proposed meld.", explanation };
}
function risk(title: string, prompt: string, ids: string, goal: CanastaMeldGoal, publicMelds: [string, string][],
  choices: [string, string, string, string][], workedChoice = 0): CanastaExercise {
  const session = position(ids);
  session.hand.hands = [session.hand.hands[0], [], [], []];
  session.hand.sides[0].melds = publicMelds.map(([rank, ids]) => ({ rank, cards: canastaCards(ids) }));
  const visible = new Set([...session.hand.hands[0], ...session.hand.discards, ...session.hand.sides[0].melds.flatMap(meld => meld.cards)].map(card => card.id));
  session.hand.stock = canastaDeck(0).filter(card => !visible.has(card.id));
  const moves = choices.map(([label, rank, selected, explanation], index) => ({ id: String(index), label, explanation,
    action: { type: "meld" as const, groups: [{ rank, cardIds: selected.split(" ") }] } }));
  return { title, prompt, session, explanation: moves[workedChoice].explanation, strategy: { goal, choices: moves } };
}
function discardPlan(title: string, ids: string, goal: CanastaDiscardGoal, prompt: string, explanation: string, closed?: [string, string]): CanastaExercise {
  const session = position(ids);
  if (closed) session.hand.sides[1] = { opened: true, threes: [], melds: [{ rank: closed[0], cards: canastaCards(closed[1]) }] };
  return { title, session, discardGoal: goal, prompt, explanation };
}
function specialHand(title: string, ids: string, explanation: string, opened = false): CanastaExercise {
  const session = position(ids, opened);
  session.hand.drewStock = true;
  return { title, session, action: { type: "special" }, prompt: `Your team ${opened ? "has already opened" : "has not opened"}. You drew from stock. Can you declare this special hand now?`, explanation };
}
export const canastaExercises: Record<string, CanastaExercise[]> = {
  "discard-plan": [
    discardPlan("Keep a natural pair", "0-QC 0-QD 0-4C 0-2D", "keep-support", "The pile is not empty. Keep your natural queen pair and wild card. Choose an isolated natural discard.",
      "4♣ has no matching card. Keeping the two queens preserves a potential meld or pile pickup; the wild is not an ordinary discard."),
    discardPlan("Discard a closed rank", "1-9S 0-QC 0-QD 0-5C", "closed-rank", "The opponents have a completed nines canasta. The pile is not empty. Choose a card whose rank cannot be used to take the pile.",
      "9♠ belongs to a closed rank. Nobody can take the pile on a nine. The other ranks are still live.", ["9", "0-9C 0-9D 0-9H 0-9S 1-9C 1-9D 1-9H"]),
    discardPlan("Reduce held-card danger", "0-7C 0-7D 0-7H 0-KC", "held-danger", "The pile is not empty. Three sevens in your hand would cost 1500 extra points if the hand ended now. Which discard removes that exposure?",
      "Any seven leaves only two sevens in hand and removes that conditional 1500-point penalty. Keeping the group might help later, but the goal here is to reduce exposure now.")
  ],
  special: [
    specialHand("A straight", "0-AC 0-2D 0-3H 0-4S 0-5C 0-6D 0-7H 0-8S 0-9C 0-10D 0-JH 0-QS 0-KC 0-JR",
      "One of every rank from ace through king plus a joker makes a straight. Declaring ends the hand for 3000 points instead of ordinary team scoring."),
    specialHand("Pairs with a missing rank", "0-2C 0-2D 0-4C 0-4D 0-5C 0-5D 0-6C 0-6D 0-8C 0-8D 0-9C 0-9D 0-AC 0-AD",
      "Seven natural pairs without twos earn 2500. With a pair of twos, you also need pairs of aces and sevens (2000 points); this hand lacks sevens."),
    specialHand("Garbage", "0-4C 0-4D 0-4H 0-5C 0-5D 0-5H 0-8C 0-8D 0-8H 0-8S 0-9C 0-9D 0-9H 0-9S",
      "Two groups of three and two groups of four, with no threes, twos or jokers, make garbage for 2000 points.")
  ],
  values: [
    values("Start with ordinary cards", "0-4C 0-7D 0-8H 0-QS", ["20", "30", "40"], "The four and seven count 5 each. The eight and queen count 10 each: 5 + 5 + 10 + 10 = 30 points."),
    values("Count wild cards at their own value", "0-AC 0-2D 0-JR", ["60", "70", "90"], "The ace counts 20, the two counts 20, and the joker counts 50: 20 + 20 + 50 = 90 points. Wilds keep their own point value."),
    values("Where 150 comes from", "0-QC 0-QD 0-QH 0-KC 0-KD 0-JR 0-JB", ["70", "125", "150"], "Three queens count 30. Two kings count 20, and two jokers count 100. Together: 30 + 20 + 100 = 150 card points. The opening lesson checks the meld rules separately.")
  ],
  melds: [
    meld("Match the rank", "0-QC 0-QD 0-QH 0-4C 0-5C", "Q", "0-QC 0-QD 0-QH", "Three natural queens make a legal meld. Two cards remain, so you can discard and continue."),
    meld("Keep sevens natural", "0-7C 0-7D 0-2C 0-4C 0-5C", "7", "0-7C 0-7D 0-2C", "Sevens cannot use wild cards. Keep this pair until another natural seven arrives."),
    meld("The rule of five", "0-QC 0-QD 0-2C 0-4C 0-5C", "Q", "0-QC 0-QD 0-2C", "After your partnership opens, you need five natural cards before adding wilds to this rank.")
  ],
  opening: [
    opening("Combine your groups", 0, "0-QC 0-QD 0-QH 0-KC 0-KD 0-JR 0-JB 0-4C", [["Q", "0-QC", "0-QD", "0-QH"], ["K", "0-KC", "0-KD", "0-JR", "0-JB"]]),
    opening("A higher minimum", 3200, "0-QC 0-QD 0-QH 0-KC 0-KD 0-JR 0-JB 0-4C", [["Q", "0-QC", "0-QD", "0-QH"], ["K", "0-KC", "0-KD", "0-JR", "0-JB"]]),
    opening("Check all opening conditions", 5100, "0-QC 0-QD 0-QH 0-KC 0-KD 0-KH 0-JR 0-JB 0-AC 0-AD 0-AH 0-4C", [["Q", "0-QC", "0-QD", "0-QH"], ["K", "0-KC", "0-KD", "0-KH", "0-JR", "0-JB"], ["A", "0-AC", "0-AD", "0-AH"]])
  ],
  risk: [
    risk("Compare melds", "Both moves are legal. Which starts no unfinished-meld penalty on the table?",
      "0-QC 0-QD 0-QH 0-2C 0-JR 0-JB 0-4C 0-5C", "avoid_new_penalty", [], [
        ["Meld queens", "Q", "0-QC 0-QD 0-QH", "The queens start an ordinary meld with no unfinished-meld penalty. The separate three-card wild meld would carry a possible 2000-point penalty. Both moves are legal; this question compares the commitment on the table, not your final hand score."],
        ["Start wild meld", "Wild", "0-2C 0-JR 0-JB", "That wild meld is legal, but it still needs four cards. It carries a possible 2000-point penalty if the hand ends first. The queens start no unfinished-meld penalty."]
      ]),
    risk("Finish sevens", "Both moves are legal. Which removes an existing unfinished-meld penalty?",
      "1-7H 0-AC 0-AD 0-AH 0-4C 0-5C", "remove_penalty", [["7", "0-7C 0-7D 0-7H 0-7S 1-7C 1-7D"]], [
        ["Start aces", "A", "0-AC 0-AD 0-AH", "Starting pure aces is legal, but it adds a possible 2500-point penalty while your sevens still need one card. Finish the sevens to remove the existing commitment."],
        ["Finish sevens", "7", "1-7H", "The seventh seven completes the canasta and removes its possible 2500-point unfinished penalty. Starting pure aces instead leaves the sevens unfinished and creates another 2500-point commitment."]
      ], 1),
    risk("Use your wilds", "Both moves are legal. Which completes a canasta without creating a new unfinished-meld penalty?",
      "0-2C 0-2D 0-JR 0-4C 0-5C", "complete_without_new_penalty", [["J", "0-JC 0-JD 0-JH 0-JS 1-JC"]], [
        ["Finish jacks", "J", "0-2C 0-2D", "Five natural jacks allow two wilds. This completes a mixed canasta with a 300-point end-of-hand bonus and no unfinished-meld penalty. Starting a separate wild meld would leave a possible 2000-point commitment."],
        ["Start wild meld", "Wild", "0-2C 0-2D 0-JR", "The separate wild meld is legal, but needs four more cards and carries a possible 2000-point penalty. These wilds can instead finish your existing jacks canasta."]
      ])
  ],
  pile: [
    pile("A natural pair", "0-QC 0-QD 0-4C 0-6C", "0-QC 0-QD", true, "Two natural queens let you meld the top queen and take the rest of the pile."),
    pile("A wild is not a pair", "0-QC 0-2C 0-4C 0-6C", "0-QC 0-2C", true, "The pickup pair must be natural. A two cannot stand in for the second queen."),
    pile("Open from your hand", "0-QC 0-QD 0-4C 0-6C", "0-QC 0-QD", false, "Your team has not opened. The matching pair alone does not meet the 125-point opening requirement.")
  ],
  discard: [
    { title: "An empty pile", session: { ...position("0-AC 0-7C 0-4C 0-2C"), hand: { ...position("0-AC 0-7C 0-4C 0-2C").hand, discards: [] } }, prompt: "The pile is empty. Choose a legal discard.", explanation: "Discard the four. Aces and sevens cannot start an empty pile while an ordinary card is available; the two is wild." },
    { title: "Keep the wild", session: position("0-JR 0-2C 0-KC"), prompt: "You are not going out. Choose a legal discard.", explanation: "The king is the only natural card. You cannot throw a wild merely to keep the king." },
    { title: "No ordinary card", session: { ...position("0-AC 0-7C 0-2C"), hand: { ...position("0-AC 0-7C 0-2C").hand, discards: [] } }, prompt: "The pile is empty, but you have only aces, sevens, and a wild. Choose a legal discard.", explanation: "Either the ace or seven is allowed when no ordinary natural discard remains. The two stays in hand." }
  ],
  finish: [
    finish("Two canastas", 2, "0-KC", "With two completed canastas and one card left, discarding goes out for a 100-point bonus."),
    finish("One is not enough", 1, "0-KC", "One canasta is not enough to go out. Keep a card to continue until your partnership completes a second."),
    finish("Cards still in hand", 2, "0-KC 0-4C", "Two canastas permit going out, but discarding the king still leaves a four. The hand continues.")
  ],
  score: [
    scoring("One natural canasta", 1, "0-KC", "", ["560", "500", "570"]),
    scoring("Threes need two canastas", 1, "0-KC 0-4C", "0-3H", ["655", "555", "455"]),
    scoring("Add the partnership score", 2, "0-KC 0-4C", "0-3H", ["1125", "1225", "1235"])
  ]
};

const companions: Record<string, CanastaExercise[]> = {
  "discard-plan": [
    discardPlan("Keep another pair", "0-JC 0-JD 0-6D 1-JB", "keep-support", "The pile is not empty. Keep the jacks and wild. Choose an isolated natural discard.",
      "6♦ has no natural match. Keeping the jacks gives you a potential natural pair for a later pile pickup."),
    discardPlan("Another closed rank", "1-10S 0-KC 0-KD 0-6D", "closed-rank", "The opponents have completed tens. The pile is not empty. Discard the rank that cannot be picked up.",
      "10♠ is closed. The remaining ranks are live, regardless of what opponents might hold.", ["10", "0-10C 0-10D 0-10H 0-10S 1-10C 1-10D 1-10H"]),
    discardPlan("Reduce ace exposure", "0-AC 0-AD 0-AH 0-6C", "held-danger", "The pile is not empty. Reduce the 1500-point held-ace penalty if the hand ends before your next turn.",
      "Any ace leaves fewer than three aces. The six would leave the whole penalty commitment.")
  ],
  special: [
    specialHand("Seven natural pairs", "0-4C 0-4D 0-5C 0-5D 0-6C 0-6D 0-7C 0-7D 0-8C 0-8D 0-9C 0-9D 0-AC 0-AD",
      "Seven pairs without twos, jokers or threes qualify for 2500 points."),
    specialHand("Pairs with twos", "0-2C 0-2D 0-5C 0-5D 0-6C 0-6D 0-7C 0-7D 0-8C 0-8D 0-9C 0-9D 0-AC 0-AD",
      "Seven pairs including twos, aces and sevens qualify for 2000 points."),
    specialHand("Already opened", "0-6C 0-6D 0-6H 0-7C 0-7D 0-7H 0-JC 0-JD 0-JH 0-JS 0-QC 0-QD 0-QH 0-QS",
      "The shape qualifies as garbage, but your team already opened. Special hands must be declared before either partner opens.", true)
  ],
  values: [
    values("Count another four cards", "0-5D 0-6S 0-9C 0-KH", ["20", "30", "40"], "The five and six count 5 each; the nine and king count 10 each: 5 + 5 + 10 + 10 = 30 points."),
    values("Another wild-card total", "1-AD 1-2C 1-2S 1-JB", ["60", "90", "110"], "The ace and both twos count 20 each; the joker counts 50: 20 + 20 + 20 + 50 = 110 points."),
    values("Add another collection", "0-JC 0-JD 0-JH 0-10C 0-10D 1-JR 1-JB", ["70", "125", "150"], "Three jacks count 30, two tens count 20, and two jokers count 100: 30 + 20 + 100 = 150 points.")
  ],
  melds: [
    meld("Another natural group", "0-JC 0-JD 0-JH 0-5D 0-6D", "J", "0-JC 0-JD 0-JH", "Three natural jacks make a meld; leave cards for your discard and later turn."),
    meld("Another pair of sevens", "1-7H 1-7S 1-JR 0-5D 0-6D", "7", "1-7H 1-7S 1-JR", "A joker cannot complete a sevens meld. Sevens stay natural."),
    meld("Five naturals first", "0-10C 0-10D 0-10H 0-10S 1-10C 0-2D 0-5D 0-6D", "10", "0-10C 0-10D 0-10H 0-10S 1-10C 0-2D", "Five natural tens allow a wild after opening. This six-card meld still needs one more card for a canasta.")
  ],
  opening: [
    opening("Count another opening", 0, "0-JC 0-JD 0-JH 0-10C 0-10D 0-JR 0-2H 0-4D 0-6H", [["J", "0-JC", "0-JD", "0-JH"], ["10", "0-10C", "0-10D", "0-JR", "0-2H"]]),
    opening("Reach 155", 3500, "0-JC 0-JD 0-JH 0-10C 0-10D 0-10H 0-JR 0-JB 0-4D 0-6H", [["J", "0-JC", "0-JD", "0-JH"], ["10", "0-10C", "0-10D", "0-10H", "0-JR", "0-JB"]]),
    opening("Below 180", 5500, "0-JC 0-JD 0-JH 0-10C 0-10D 0-10H 0-JR 0-JB 0-4D 0-6H", [["J", "0-JC", "0-JD", "0-JH"], ["10", "0-10C", "0-10D", "0-10H", "0-JR", "0-JB"]])
  ],
  risk: [
    risk("Joker risk", "Both moves are legal. Which starts no unfinished-meld penalty on the table?",
      "0-KC 0-KD 0-KH 0-JR 0-JB 1-JR 1-JB 0-5C 0-6C", "avoid_new_penalty", [], [
        ["Meld kings", "K", "0-KC 0-KD 0-KH", "The ordinary kings meld starts no unfinished-meld penalty. A wild meld containing all four jokers would be legal, but would cost 2500 if left unfinished."],
        ["Start wild meld", "Wild", "0-JR 0-JB 1-JR 1-JB", "All four jokers make a legal wild meld, but it needs three more cards. With all four jokers its unfinished penalty is 2500, not 2000. The kings avoid that new commitment."]
      ]),
    risk("Finish aces", "Both moves are legal. Which removes an existing unfinished-meld penalty?",
      "1-AH 0-7C 0-7D 0-7H 0-5C 0-6C", "remove_penalty", [["A", "0-AC 0-AD 0-AH 0-AS 1-AC 1-AD"]], [
        ["Start sevens", "7", "0-7C 0-7D 0-7H", "The sevens are legal, but add a possible 2500-point penalty. The aces still need only one card; finish them to remove that existing commitment."],
        ["Finish aces", "A", "1-AH", "The seventh natural ace completes the canasta and removes its possible 2500-point penalty. Starting sevens would add another unfinished commitment instead."]
      ], 1),
    risk("Finish queens", "Both moves are legal. Which completes a canasta without creating a new unfinished-meld penalty?",
      "1-2D 1-2C 1-JB 0-5C 0-6C", "complete_without_new_penalty", [["Q", "0-QC 0-QD 0-QH 0-QS 1-QC 1-QD"]], [
        ["Finish queens", "Q", "1-2D", "Six natural queens need only one wild to finish a mixed canasta. That preserves the other wilds without starting a new penalty commitment."],
        ["Start wild meld", "Wild", "1-2D 1-2C 1-JB", "The new wild meld is legal, but needs four more cards and carries a possible 2000-point penalty. One of these wilds can already complete the queens canasta."]
      ])
  ],
  pile: [
    pile("Another natural pair", "0-QH 0-QS 0-5D 0-6H", "0-QH 0-QS", true, "The natural queens can take the queen-topped pile. The buried cards join your hand."),
    pile("Jokers cannot replace the pair", "0-QS 1-JB 0-5D 0-6H", "0-QS 1-JB", true, "A joker does not qualify as a natural queen. Draw stock instead."),
    pile("The buried cards cannot open", "0-QH 0-QS 0-10D 0-6H", "0-QH 0-QS", false, "Open from cards already in your hand. You cannot borrow cards from inside the pile to qualify.")
  ],
  discard: [
    { title: "Start a different empty pile", session: { ...position("1-AD 1-7D 1-6S 1-2H"), hand: { ...position("1-AD 1-7D 1-6S 1-2H").hand, discards: [] } }, prompt: "Which card can start this empty pile?", explanation: "The six is an ordinary natural card, so discard it rather than the ace, seven or wild." },
    { title: "Another restricted wild", session: position("1-JB 1-2H 1-QS"), prompt: "Choose a legal discard without going out.", explanation: "The queen is the only ordinary natural card; keep the wild cards." },
    { title: "Only restricted naturals remain", session: { ...position("1-AD 1-7H 1-2S"), hand: { ...position("1-AD 1-7H 1-2S").hand, discards: [] } }, prompt: "Choose a legal card for this empty pile.", explanation: "Either the ace or seven is allowed because no ordinary natural discard remains." }
  ],
  finish: [
    finish("Finish with a different king", 2, "1-KD", "Two canastas and the final discard allow going out."),
    finish("Still waiting for a second", 1, "0-KC 0-5D", "One canasta does not allow going out, and a card would remain after discarding."),
    finish("One final card", 2, "1-KH", "With two canastas and only the king left, its discard ends the hand.")
  ],
  score: [
    scoring("Subtract an ace", 1, "0-AC", "", ["550", "570", "590"]),
    scoring("Threes without a canasta", 0, "0-QD", "0-3D", ["90", "-10", "-110"]),
    scoring("Two exposed red threes", 2, "0-QD 0-6H", "0-3H 0-3D", ["1325", "1425", "1440"])
  ]
};

export function canastaExerciseChoices(topic: string, step: CanastaExercise) {
  if (step.strategy) return step.strategy.choices.map(({ id, label }) => ({ id, label }));
  if (isCanastaDiscardTopic(topic)) return step.session.hand.hands[0].map(card => ({ id: card.id, label: card.label }));
  if (topic === "special") return [{ id: "yes", label: "Declare" }, { id: "no", label: "Keep playing" }];
  if (topic === "score" || topic === "values") return step.options!.map(id => ({ id, label: `${id} points` }));
  return [{ id: "yes", label: topic === "pile" ? "Take pile" : topic === "finish" ? "Go out" : "Meld" },
    { id: "no", label: topic === "pile" ? "Draw stock" : "Keep cards" }];
}
export function isCanastaDiscardTopic(topic: string) { return topic === "discard" || topic === "discard-plan"; }

export function canastaLearningSteps(topic: string): CanastaExercise[] {
  return canastaExercises[topic].map((step, index) => ({ ...step,
    teaching: { stage: teachingStages[index], guidance: index === 0 ? step.explanation : index === 1
      ? topic === "values" ? "Aces and twos count 20; jokers count 50. Add their own values, even when wild."
        : topic === "opening" ? "Count the staged groups and check the opening minimum at this score."
        : topic === "risk" ? "Both moves are legal. Compare which unfinished-meld penalties they add or remove."
        : "Check the partnership's public position as well as your own cards." : undefined },
    followUp: { ...companions[topic][index], teaching: { stage: "reinforcement", guidance: topic === "risk" ? "Compare the visible commitments again. Both choices are legal." : "Apply the same rule to this position." } }
  }));
}

export const canastaHasInteractiveExample = (topic: string) => topic === "pile";

export function canastaCourseLearningSteps(topic: string): CanastaExercise[] {
  const practice = canastaLearningSteps(topic);
  if (!canastaHasInteractiveExample(topic)) return practice;
  return [0, 3200].map((score, index): CanastaExercise => {
    const example = pile("Take the pile", "0-QC 0-QD 0-QH 0-KC 0-KD 0-JR 0-JB 0-4C", "0-QC 0-QD", false,
      "The two staged groups total 150 points from your hand. The top queen cannot count toward your opening.");
    example.session.scores[0] = score;
    example.action = { type: "pickup", pair: ["0-QC", "0-QD"], groups: [
      { rank: "Q", cardIds: ["0-QC", "0-QD", "0-QH"] },
      { rank: "K", cardIds: ["0-KC", "0-KD", "0-JR", "0-JB"] }
    ] };
    return { ...example, prompt: "Can this 150-point opening take the pile?",
      teaching: { stage: index === 0 ? "worked" : "supported", guidance: index === 0
        ? "Queens: 30. Kings and jokers: 120. Together, 150 reaches the 125 minimum. Take the pile."
        : "Same hand and top discard, but your team has 3200 points. Check the new opening minimum without counting the top queen." } };
  }).concat(practice);
}

export function canastaPilePosition(step: CanastaExercise, selected?: string) {
  const action = step.action;
  if (action?.type !== "pickup") throw Error("Expected a Canasta pickup exercise.");
  const before = step.session.hand, side = before.sides[0], top = before.discards.at(-1)!;
  const minimum = initialCanastaMinimum(step.session.scores[0]);
  const staged = action.groups.flatMap(group => group.cardIds);
  const points = before.hands[0].filter(card => staged.includes(card.id)).reduce((sum, card) => sum + canastaValue(card), 0);
  let next: CanastaSession | undefined, blocked = "";
  if (selected) {
    try { next = transitionCanastaSession(step.session, action); }
    catch (cause) { blocked = !side.opened && !action.groups.length && !canastaPickupBlockReason(before)
      ? `Your team must open from hand with at least ${minimum} points before taking the pile.`
      : (cause as Error).message; }
  }
  const taken = selected === "yes" && next ? next.hand : undefined;
  const hand = taken ?? before;
  const matching = action.groups.find(group => group.rank === top.rank);
  const other = action.groups.filter(group => group.rank !== top.rank);
  const matchingCards = taken ? taken.sides[0].melds.find(meld => meld.rank === top.rank)?.cards ?? []
    : before.hands[0].filter(card => (matching?.cardIds ?? action.pair).includes(card.id));
  const otherCards = taken ? taken.sides[0].melds.filter(meld => meld.rank !== top.rank).flatMap(meld => meld.cards)
    : before.hands[0].filter(card => other.some(group => group.cardIds.includes(card.id)));
  const opening = side.opened ? "" : `${points} points from hand meets the ${minimum} minimum. `;
  const buried = before.discards.length - 1;
  const explanation = !selected ? "" : taken
    ? `${opening}The top queen joined your meld. ${buried} buried card${buried === 1 ? "" : "s"} joined your hand.`
    : selected === "yes"
      ? `${blocked} The pile stays in place. Draw stock instead.`
      : next ? `${opening}Drawing stock is legal, but you can take the pile. The stock card is unknown.`
        : `${blocked} Draw stock instead; the stock card is unknown.`;
  return {
    hand: hand.hands[0],
    groups: [
      { label: "Top discard", cards: hand.discards.slice(-1), empty: "Taken" },
      { label: taken ? "Queen meld" : matching ? "Staged queens" : "Proposed pair", cards: matchingCards, empty: "None" },
      { label: taken ? "Other melds" : "Other opening", cards: otherCards, empty: "None" }
    ],
    summary: [
      { label: "Score", value: String(step.session.scores[0]) },
      { label: "Team", value: hand.sides[0].opened ? "Open" : "Not open" },
      { label: "Opening", value: side.opened ? "—" : `${points}/${minimum}` },
      { label: "Pile", value: String(hand.discards.length) }
    ],
    answer: { good: selected === (next ? "yes" : "no"), illegal: selected === "yes" && !next, text: explanation }
  };
}

export function canastaFeedbackBreakdown(topic: string, step: CanastaExercise): FeedbackBreakdown {
  const { hand, scores } = step.session;
  if (step.strategy) return { label: "Visible meld consequences", rows: step.strategy.choices.map(choice => {
    const result = canastaMeldDecision(canastaObservation(step.session), choice.action, step.strategy!.goal);
    return { label: choice.label, value: `${result.legal ? "Legal" : "Illegal"}; ${result.changes.filter(change => change.completed).length} canastas completed. Unfinished-meld penalties if play ends: ${-result.penaltyBefore} to ${-result.penaltyAfter} points.` };
  }) };
  if (topic === "values") return { label: "Card points, not meld legality", rows: [
    ...hand.hands[0].map(card => ({ label: card.rank === "Joker" ? "Joker" : card.rank, value: `${canastaValue(card)} points` })),
    { label: "Total", value: `${hand.hands[0].reduce((sum, card) => sum + canastaValue(card), 0)} points` }
  ] };
  if (step.discardGoal) return { label: "Legal discard comparison", rows: hand.hands[0].map(card => {
    const facts = canastaDiscardLearning(canastaObservation(step.session), card.id)!;
    return { label: formatCardLabel(card), value: !facts.legal ? "Illegal" : step.discardGoal === "held-danger"
      ? `Conditional held penalty: ${facts.heldPenaltyAfter} points` : step.discardGoal === "closed-rank"
        ? facts.closedRank ? "Closed rank" : "Live rank"
        : facts.matchingLeft === 1 ? "Breaks a pair" : facts.matchingLeft > 1 ? "Reduces a matching group"
          : facts.meldChanges.length ? "Could add to a meld" : "No matching cards given up" };
  }) };
  if (topic === "special") {
    const special = canastaSpecial(hand.hands[0]);
    return { label: "Special hand check", rows: [{ label: "Shape", value: special ? `${special.name} (${special.points} points)` : "Not a special hand" },
      { label: "Stock draw", value: hand.drewStock ? "Yes" : "No" }, { label: "Team opened", value: hand.sides[0].opened ? "Yes" : "No" }] };
  }
  if (topic === "score") {
    const score = scoreCanastaSide(hand.sides[0], [hand.hands[0], hand.hands[2]], false);
    return { label: "Partnership hand score", rows: [
      { label: "Canasta bonuses", value: String(score.bonuses) }, { label: "Meld values", value: String(score.melds) },
      { label: "Threes", value: String(score.threes) }, { label: "Penalties", value: String(-score.penalties) },
      { label: "Cards held", value: String(-score.inHand) }, { label: "Total", value: String(score.total) }] };
  }
  const groups = step.action?.type === "meld" ? step.action.groups : [];
  const ids = groups.flatMap(group => group.cardIds);
  return { label: "Check the position", rows: [
    { label: "Partnership", value: hand.sides[0].opened ? "Already opened" : `Needs ${initialCanastaMinimum(scores[0])}` },
    ...(groups.length ? [{ label: "Proposed cards", value: `${hand.hands[0].filter(card => ids.includes(card.id)).reduce((sum, card) => sum + canastaValue(card), 0)} points` }] : []),
    { label: "Completed canastas", value: String(completedCanastas(hand.sides[0])) }] };
}

export function answerCanastaExercise(topic: string, step: CanastaExercise, answer: string) {
  if (!canastaExerciseChoices(topic, step).some(choice => choice.id === answer)) return { good: false, illegal: true, text: "Choose one of the available answers." };
  if (topic === "pile") return canastaPilePosition(step, answer).answer;
  if (step.strategy) {
    const choice = step.strategy.choices.find(choice => choice.id === answer)!;
    const result = canastaMeldDecision(canastaObservation(step.session), choice.action, step.strategy.goal);
    return { good: result.correct, illegal: !result.legal, text: choice.explanation };
  }
  if (step.discardGoal) {
    const facts = canastaDiscardLearning(canastaObservation(step.session), answer)!;
    return { good: canastaDiscardGoalMet(facts, step.discardGoal), illegal: !facts.legal, text: step.explanation };
  }
  if (topic === "values") return { good: answer === String(step.session.hand.hands[0].reduce((sum, card) => sum + canastaValue(card), 0)), illegal: false, text: step.explanation };
  if (topic === "score") return { good: answer === String(scoreCanastaSide(step.session.hand.sides[0], [step.session.hand.hands[0], step.session.hand.hands[2]], false).total), illegal: false, text: step.explanation };
  let legal = false, ends = false;
  try {
    const next = transitionCanastaSession(step.session, topic === "discard" ? { type: "discard", cardId: answer } : step.action!);
    legal = true; ends = next.hand.phase === "complete";
  } catch { /* The lesson asks whether this exact action is permitted. */ }
  const expected = topic === "finish" ? legal && ends : legal;
  return { good: topic === "discard" ? legal : (answer === "yes") === expected,
    illegal: topic === "discard" ? !legal : answer === "yes" && !legal,
    text: step.explanation };
}
