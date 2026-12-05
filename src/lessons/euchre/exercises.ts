import { euchreDeck, euchreEffectiveSuit, euchreTrickWinner, isLeftBower, legalEuchreCards, scoreEuchreHand } from "../../domain/euchreRules";
import { trickTakingSeats } from "../../domain/trickTakingScore";
import { evaluateEuchreAnswer, euchreQuestionPosition, euchreRecommendedChoice, type EuchreQuestion } from "../../domain/euchreLearning";
import { euchreCallChoices } from "../../domain/euchrePolicy";
import { createEuchreTurnLesson, discardEuchreTurnLesson } from "../../domain/euchreTurnLesson";
import type { EuchreSession } from "../../domain/euchreSession";
import { formatCardLabel, suitSymbol } from "../../presentation/cardDisplay";
import { compareEuchreCards, euchreSeatNames, euchreSuitNames } from "../../presentation/euchreDisplay";
import { sortCardsForDisplay } from "../../presentation/cardOrdering";
import { teachingStages, type Teaching, type FeedbackBreakdown } from "../learningPresentation";
import type { DecisionReview } from "../decisionReview";

export const euchreCards = (ids: string) => ids ? ids.split(" ").map(id => {
  const card = euchreDeck().find(card => card.id === id);
  if (!card) throw Error(`Unknown Euchre card: ${id}`);
  return card;
}) : [];
export type EuchreExerciseStep = EuchreQuestion & { id: string; title: string; teaching?: Teaching; followUp?: EuchreExerciseStep;
  linked?: { stage: "discard" | "play"; session: EuchreSession } };
const step = (id: string, title: string, kind: EuchreQuestion["kind"], trump: EuchreQuestion["trump"], hand: string,
  extra: Partial<EuchreQuestion> = {}): EuchreExerciseStep => ({ id, title, kind, trump, hand: euchreCards(hand), ...extra });
const trick = (ids: string) => euchreCards(ids).map((card, index) => ({ seat: ([3, 0, 1] as const)[index], card }));
const completeTrick = (ids: string) => euchreCards(ids).map((card, index) => ({ seat: ([3, 0, 1, 2] as const)[index], card }));

function openingPlay(ordered: EuchreSession, cardId: string): EuchreExerciseStep {
  const session = discardEuchreTurnLesson(ordered, cardId), hand = session.hand;
  return { ...step("h3", "First trick", "follow", hand.contract!.trump, "", {
    dealer: 2, contract: hand.contract!, trick: hand.currentTrick
  }), hand: hand.hands[2], linked: { stage: "play", session } };
}
function linkedHand(seed: number): EuchreExerciseStep[] {
  const { calling, ordered } = createEuchreTurnLesson(seed), trump = ordered.hand.contract!.trump;
  const pickup = { ...step("h1", "Dealer pickup", "pickup", trump, "", {
    dealer: 2, upcard: calling.hand.upcard, round: 1
  }), hand: calling.hand.hands[2] };
  const discard: EuchreExerciseStep = { ...step("h2", "Discard to five", "discard", trump, "", {
    dealer: 2, contract: ordered.hand.contract!
  }), hand: ordered.hand.hands[2], linked: { stage: "discard", session: ordered } };
  return [pickup, discard, openingPlay(ordered, euchreRecommendedChoice(discard))];
}

export function continueEuchreLinkedSteps(steps: EuchreExerciseStep[], index: number, selected: string) {
  const linked = steps[index].linked;
  if (linked?.stage !== "discard") return steps;
  const next = openingPlay(linked.session, selected);
  return steps.map((step, at) => at > index && step.linked?.stage === "play"
    ? { ...next, teaching: step.teaching, followUp: step.followUp } : step);
}

export const euchreExercises: Record<string, EuchreExerciseStep[]> = {
  "first-trick": [
    step("t1", "One trick", "winner", "H", "", { trick: completeTrick("9C KC AC QC") }),
    step("t2", "Read the lead", "winner", "H", "", { trick: completeTrick("KS 9S AD QS") }),
    step("t3", "Trump wins", "winner", "H", "", { trick: completeTrick("AC KC 9H QC") })
  ],
  bowers: [
    step("b1", "The trump jack comes first", "bower", "H", "JH JD AH 9C KS"),
    step("b2", "The other black jack", "bower", "S", "JC AS KS QD 10H"),
    step("b3", "Read the new trump", "bower", "D", "AD QD JD JH AC")
  ],
  follow: [
    step("f1", "A heart in disguise", "follow", "H", "JD 9C QS AD KS", { trick: [{ seat: 1, card: euchreCards("9H")[0] }] }),
    step("f2", "A printed diamond is not enough", "follow", "H", "JD 10D AC KS 9S", { trick: [{ seat: 1, card: euchreCards("KD")[0] }] }),
    step("f3", "The left bower leads", "follow", "S", "9S AH 10D KC QD", { trick: [{ seat: 1, card: euchreCards("JC")[0] }] })
  ],
  order: [
    step("o1", "Call with trump control", "call", "H", "JH JD AH AC 9S", { upcard: euchreCards("QH")[0], round: 1, dealer: 1 }),
    step("o2", "Passing is a decision", "call", "S", "9S QH 10D KC 9H", { upcard: euchreCards("KS")[0], round: 1, dealer: 1 }),
    step("o3", "Return to five cards", "discard", "S", "JS JC AS AH 9D KD", { dealer: 2 })
  ],
  second: [
    step("s1", "Find another strong suit", "call", "H", "JH JD AH AC 9S", { upcard: euchreCards("KC")[0], round: 2, dealer: 1 }),
    step("s2", "The rejected suit stays out", "call", "S", "JS JC AS 9H 10D", { upcard: euchreCards("QH")[0], round: 2, dealer: 1 }),
    step("s3", "You may still pass", "call", "D", "9C 10D QH KS 9H", { upcard: euchreCards("AC")[0], round: 2, dealer: 1 })
  ],
  hand: linkedHand(14),
  partner: [
    step("p1", "Let North keep the winner", "partner", "H", "9C AC 9H JD KS", { trick: trick("QC KC 10C") }),
    step("p2", "Win the trick cheaply", "partner", "S", "QS AS 9H JC KD", { trick: trick("KC 10C 10S") }),
    step("p3", "Keep a secure bower", "partner", "D", "9D AD AC KS 10S", { trick: trick("KD JD QD") })
  ],
  "win-enough": [
    step("w1", "Win without the ace", "win-enough", "H", "KC AC 9H 10D QS", { trick: trick("9C 10C QC") }),
    step("w2", "Keep both bowers", "win-enough", "H", "AH JH JD 9C KS", { trick: trick("9H 10H QH") }),
    step("w3", "Trump without wasting a bower", "win-enough", "D", "10D JD JH AC KC", { trick: trick("KS 9S 9D") })
  ],
  alone: [
    step("a1", "Try a sweep", "alone", "H", "JH JD AH KH QH", { round: 2, upcard: euchreCards("9C")[0] }),
    step("a2", "Keep North", "alone", "H", "JH AH 9H AC 9S", { round: 2, upcard: euchreCards("9C")[0] }),
    step("a3", "Keep cover", "alone", "S", "JS JC AS KS 9H", { round: 2, upcard: euchreCards("9C")[0] })
  ],
  score: [
    step("c1", "Make your call", "score", "H", "", { contract: { maker: 2, trump: "H", alone: false }, makerTricks: 3 }),
    step("c2", "A lone-hand sweep", "score", "S", "", { contract: { maker: 0, trump: "S", alone: true }, makerTricks: 5 }),
    step("c3", "Euchre the makers", "score", "D", "", { contract: { maker: 1, trump: "D", alone: false }, makerTricks: 2 })
  ]
};
const followUps: Record<string, EuchreExerciseStep[]> = {
  "first-trick": [
    step("t1r", "Highest led card", "winner", "S", "", { trick: completeTrick("9D AD KD QD") }),
    step("t2r", "Read the first suit", "winner", "S", "", { trick: completeTrick("KH 9H AC QH") }),
    step("t3r", "Trump wins", "winner", "D", "", { trick: completeTrick("AS KS 9D QS") })
  ],
  bowers: [
    step("b1r", "The other red trump", "bower", "D", "JD JH AD 9S KC"),
    step("b2r", "The other black bower", "bower", "C", "JS AC KC QH 10D"),
    step("b3r", "A jack outranks an ace", "bower", "C", "AC QC JC JS AH")
  ],
  follow: [
    step("f1r", "A club in disguise", "follow", "C", "JS 9H QD AC KH", { trick: [{ seat: 1, card: euchreCards("9C")[0] }] }),
    step("f2r", "Follow the real spade", "follow", "C", "JS 10S AH KD 9D", { trick: [{ seat: 1, card: euchreCards("KS")[0] }] }),
    step("f3r", "Another left-bower lead", "follow", "D", "9D AS 10C KH QC", { trick: [{ seat: 1, card: euchreCards("JH")[0] }] })
  ],
  order: [
    step("o1r", "Control the black trumps", "call", "C", "JC JS AC AD 9H", { upcard: euchreCards("QC")[0], round: 1, dealer: 1 }),
    step("o2r", "Do not call on hope alone", "call", "D", "9D QS 10C KH 9S", { upcard: euchreCards("KD")[0], round: 1, dealer: 1 }),
    step("o3r", "Keep the red bowers", "discard", "H", "JH JD AH AC 9S KS", { dealer: 2 })
  ],
  second: [
    step("s1r", "Name a different trump", "call", "C", "JC JS AC AD 9H", { upcard: euchreCards("KH")[0], round: 2, dealer: 1 }),
    step("s2r", "Compare three available suits", "call", "D", "JD JH AD 9S 10C", { upcard: euchreCards("QS")[0], round: 2, dealer: 1 }),
    step("s3r", "Passing twice is allowed", "call", "S", "9D 10C QS KH 9S", { upcard: euchreCards("AD")[0], round: 2, dealer: 1 })
  ],
  hand: linkedHand(29).map((step, index) => ({ ...step, id: `h${index + 1}r`, linked: undefined })),
  partner: [
    step("p1r", "Save another secure winner", "partner", "C", "9D AD 9C JS KH", { trick: trick("QD KD 10D") }),
    step("p2r", "The left bower can win", "partner", "H", "10H QH KD 9C JD", { trick: trick("KS 10S AH") }),
    step("p3r", "North's right bower holds", "partner", "S", "9S AS AD KH 10H", { trick: trick("KS JS QS") })
  ],
  "win-enough": [
    step("w1r", "Keep the stronger diamond", "win-enough", "S", "KD AD 9S 10C QH", { trick: trick("9D 10D QD") }),
    step("w2r", "Keep the black bowers", "win-enough", "C", "AC JC JS 9D KH", { trick: trick("9C 10C QC") }),
    step("w3r", "Trump with enough", "win-enough", "S", "10S JS JC AD KD", { trick: trick("KH 9H 9S") })
  ],
  alone: [
    step("a1r", "Red-suit sweep", "alone", "D", "JD JH AD KD QD", { round: 2, upcard: euchreCards("9S")[0] }),
    step("a2r", "Cover a gap", "alone", "C", "JC AC 9C AD 9H", { round: 2, upcard: euchreCards("9S")[0] }),
    step("a3r", "An outside gap", "alone", "D", "JD JH AD KD 9C", { round: 2, upcard: euchreCards("9S")[0] })
  ],
  score: [
    step("c1r", "Sweep as a partnership", "score", "C", "", { contract: { maker: 1, trump: "C", alone: false }, makerTricks: 5 }),
    step("c2r", "A lone call still needs five for four", "score", "H", "", { contract: { maker: 2, trump: "H", alone: true }, makerTricks: 4 }),
    step("c3r", "A lone call can be euchred", "score", "S", "", { contract: { maker: 0, trump: "S", alone: true }, makerTricks: 1 })
  ]
};
export function euchreExerciseChoices(question: EuchreQuestion) {
  if (question.kind === "winner" || question.kind === "pickup") return ([0, 1, 2, 3] as const)
    .map(seat => ({ id: String(seat), label: euchreSeatNames[seat] }));
  if (question.kind === "alone") return [{ id: "partner", label: "With partner" }, { id: "alone", label: "Go alone" }];
  if (question.kind === "call") return [{ id: "pass", label: "Pass" },
    ...(question.round === 1 ? [question.upcard!.suit] : ["C", "D", "H", "S"] as const).map(suit => ({ id: suit, label: `Call ${suitSymbol(suit)}` }))];
  if (question.kind === "score") {
    const answer = euchreRecommendedChoice(question), [side, points] = answer.split(":").map(Number);
    return [...new Set([answer, `${1 - side}:${points}`, `${side}:${points === 4 ? 2 : points === 2 ? 1 : 2}`])]
      .sort().map(id => ({ id, label: `${id[0] === "0" ? "Your side" : "Opponents"} +${id.slice(2)}` }));
  }
  return question.hand.map(card => ({ id: card.id, label: formatCardLabel(card) }));
}
export function euchreExercisePrompt(question: EuchreQuestion): string {
  return question.kind === "winner" ? `Trump is ${suitSymbol(question.trump)}. West led the first card, then North, East and South played. Who wins this trick and leads next?`
    : question.kind === "pickup" ? `You are South and dealer. West orders up ${formatCardLabel(question.upcard!)}. Who must pick up this card and discard?`
    : question.kind === "alone" ? `You have decided to call ${suitSymbol(question.trump)}. Which is the more conservative plan for this hand: keep North or try alone?`
    : question.kind === "bower" ? `Trump is ${suitSymbol(question.trump)}. Which is the highest trump shown?`
    : question.kind === "follow" ? `Trump is ${suitSymbol(question.trump)}. Which card may you legally play after this lead?`
    : question.kind === "call" ? question.round === 1 ? `${euchreSeatNames[question.dealer ?? 1]} is dealer. Accept the upcard suit or pass? Choose the stronger plan from this hand.`
      : `${suitSymbol(question.upcard!.suit)} was turned down. Which call, or pass, is the stronger plan?`
    : question.kind === "discard" ? `You are dealer. Trump is ${suitSymbol(question.trump)}. Which discard keeps the strongest control?`
    : question.kind === "partner" ? `Trump is ${suitSymbol(question.trump)}. South plays last. Support your side without wasting a winner.`
    : question.kind === "win-enough" ? `Trump is ${suitSymbol(question.trump)}. You play last. Choose the lowest legal card that wins for you.`
    : `${euchreSeatNames[question.contract!.maker]} called ${suitSymbol(question.trump)}${question.contract!.alone ? " alone" : " with partner"}. Makers took ${question.makerTricks} of 5 tricks. Who scores?`;
}
export function euchreExerciseFeedback(question: EuchreQuestion, selected: string): string {
  const answer = evaluateEuchreAnswer(question, selected), recommendation = euchreExerciseChoices(question).find(choice => choice.id === answer.recommended)!.label;
  if (question.kind === "winner") {
    const winner = question.trick!.find(play => String(play.seat) === answer.recommended)!;
    const led = euchreEffectiveSuit(question.trick![0].card, question.trump);
    const cut = euchreEffectiveSuit(winner.card, question.trump) === question.trump && led !== question.trump;
    return `${recommendation} wins with ${formatCardLabel(winner.card)}: ${cut ? "trump beats every non-trump" : `the highest card in the led suit, ${euchreSuitNames[led].toLowerCase()}`}. All four cards make one trick for that partnership. ${recommendation} leads next. Cards have no individual point values.`;
  }
  if (question.kind === "pickup") return `${recommendation} is dealer, so South picks up ${formatCardLabel(question.upcard!)} and privately discards one card to return to five. West's side chose trump and must win three tricks. West leads first because West sits left of South.`;
  if (question.kind === "alone") return `${recommendation} is the conservative recommendation, not a guarantee. ${answer.recommended === "alone"
    ? "Both bowers and strong remaining cards support a five-trick attempt. North sits out if you go alone."
    : "A weak outside card or limited control makes a sweep less secure. North may cover a weakness if you keep partner."} Five alone earns 4 points; three or four earns only 1. Fewer than three gives defenders 2. Either format is legal.`;
  if (question.kind === "score") {
    const result = scoreEuchreHand(question.contract!, question.makerTricks!);
    return `${result.makerTricks} maker tricks: ${result.kind === "euchred" ? "fewer than three, so defenders score 2" : result.kind === "lone-march" ? "all five alone scores 4" : result.kind === "march" ? "all five with partner scores 2" : "three or four scores 1"}. ${recommendation}. Add these points to that partnership's match total. First to 10 wins after the hand.`;
  }
  if (question.kind === "bower") return `${recommendation} is the highest trump shown. The trump jack ranks first; the other jack of the same colour ranks second and belongs to trump. Both beat the ace.`;
  if (question.kind === "follow") {
    const led = euchreEffectiveSuit(question.trick![0].card, question.trump);
    const linked = (question as EuchreExerciseStep).linked;
    if (linked?.stage === "play" && !answer.illegal) {
      const card = question.hand.find(card => card.id === selected)!;
      const winner = euchreTrickWinner([...question.trick!, { seat: 2, card }], question.trump)!;
      return `You kept this card after your own dealer discard. ${formatCardLabel(card)} is legal: ${euchreSuitNames[led].toLowerCase()} were led. ${euchreSeatNames[winner]} wins the opening trick and leads next. That is one partnership trick; the hand has four more before its score is settled.`;
    }
    return `${answer.illegal ? "That does not follow the effective suit." : "That is a legal card."} ${euchreSuitNames[led]} were led. Legal choices: ${legalEuchreCards(question.hand, question.trick!, question.trump).map(formatCardLabel).join(", ")}. The left bower counts as trump even when its printed suit differs.`;
  }
  if (question.kind === "call") {
    if (answer.illegal) return `The turned-down suit, ${suitSymbol(question.upcard!.suit)}, cannot be called in round two. Choose one of the other suits or pass.`;
    const best = euchreCallChoices(euchreQuestionPosition(question))[0];
    return `${recommendation} is the conservative recommendation from the visible hand. ${best.score >= 4 ? "Bowers, trump length and outside aces provide control for the three-trick target." : "There is too little trump control to confidently promise three tricks."} Another available call or pass is legal, but carries a different risk; this is advice, not a forced bidding rule.`;
  }
  if (question.kind === "discard") return `${recommendation} is the recommended discard: preserve trump control and outside aces, and consider making a void. Other owned cards are legal discards; they may weaken the hand.`;
  const selectedCard = question.hand.find(card => card.id === selected)!;
  if (answer.illegal) return "Follow the effective led suit first. Being able to win with a trump does not make an off-suit play legal.";
  const winner = euchreTrickWinner([...question.trick!, { seat: 2, card: selectedCard }], question.trump)!;
  return `${euchreSeatNames[winner]} wins this completed trick. ${recommendation} ${question.trick!.some(play => play.seat === 0) && euchreTrickWinner(question.trick!, question.trump) === 0
    ? "leaves North's secure winner in place without spending extra control" : "wins with the least costly available winner"}. Only the visible cards were used; no unseen reply is assumed.`;
}
export function euchreExerciseBreakdown(question: EuchreQuestion): FeedbackBreakdown {
  const contract = question.contract;
  return { label: "Euchre position", rows: [
    { label: "Trump", value: question.kind === "call" ? "Not chosen" : euchreSuitNames[question.trump] },
    ...(question.kind === "winner" ? [{ label: "Lead", value: "West" }] : []),
    ...(question.kind === "pickup" || (question as EuchreExerciseStep).linked ? [{ label: "Dealer", value: "South (you)" }, { label: "First lead", value: "West" }] : []),
    ...(question.kind === "alone" ? [{ label: "Partner", value: "North sits out only if Alone" }] : []),
    ...(question.kind === "call" ? [{ label: "Round", value: String(question.round) }, { label: "Dealer", value: euchreSeatNames[question.dealer ?? 1] }] : []),
    ...(question.kind === "score" && contract ? [
      { label: "Makers", value: contract.maker % 2 === 0 ? "You and North" : "East and West" },
      { label: "Format", value: contract.alone ? "Lone hand" : "Partnership" },
      { label: "Maker tricks", value: `${question.makerTricks} of 5` }
    ] : question.kind === "winner" ? [] : [{ label: "Maker target", value: "At least 3 of 5 tricks" }])
  ] };
}
export function euchreLearningSteps(action: string): EuchreExerciseStep[] {
  const pool = euchreExercises[action];
  if (!pool) throw Error("Unknown Euchre topic.");
  const supportedGuidance: Record<EuchreQuestion["kind"], string> = {
    winner: "Read the first suit. The highest card in that suit wins unless a trump was played; then the highest trump wins. Its player leads next.",
    pickup: "The dealer picks up an ordered card even when an opponent called. South is dealer here and returns to five cards before West leads.",
    alone: "Alone removes North's help. Look for a five-trick plan, not just enough control to make three. Either format is legal.",
    bower: "Find trump's own jack first, then the other jack of the same colour. Both outrank the ace.",
    follow: "Treat the left bower as trump. Check which cards really belong to the led suit before choosing.",
    call: "Compare bowers, trump length and outside aces against the three-trick target. Passing is legal; the rejected suit is unavailable in round two.",
    discard: "Keep five after pickup. Preserve trump control and outside aces; consider discarding a singleton to make a void.",
    partner: "Follow suit first, then read the current winner. You play last: can your partner keep this trick without spending another winner?",
    "win-enough": "Follow the effective suit and compare legal winners. Use the lowest winner to retain your higher card.",
    score: "Identify the makers and count their tricks. A lone-hand bonus needs all five; fewer than three gives two points to the defenders."
  };
  return pool.map((question, index) => ({ ...question, teaching: { stage: teachingStages[index],
    guidance: index === 0 ? `Choose ${euchreExerciseChoices(question).find(choice => choice.id === euchreRecommendedChoice(question))!.label}. ${euchreExerciseFeedback(question, euchreRecommendedChoice(question))}`
      : index === 1 ? supportedGuidance[question.kind] : undefined },
    followUp: { ...followUps[action][index], teaching: { stage: "reinforcement" } } }));
}

export const euchreHasInteractiveExample = (action: string) => action === "follow";

export function euchreCourseLearningSteps(action: string): EuchreExerciseStep[] {
  const practice = euchreLearningSteps(action);
  if (!euchreHasInteractiveExample(action)) return practice;
  const hand = "JD 10D AC KS 9S";
  return [
    { ...step("follow-example-hearts", "Follow the real suit", "follow", "H", hand, { trick: trick("9H QH AH") }),
      teaching: { stage: "worked", guidance: "Hearts are trump. Your J♦ is the left bower, so it counts as a heart. Play it to follow the heart lead." } },
    { ...step("follow-example-diamonds", "Follow the real suit", "follow", "H", hand, { trick: trick("9D QD AD") }),
      teaching: { stage: "supported", guidance: "Same hand, same trump, but diamonds are led. J♦ still counts as a heart. Which card actually follows diamonds?" } },
    ...practice
  ];
}

export function euchreFollowPosition(question: EuchreQuestion, selected?: string) {
  const before = question.trick ?? [];
  const led = before[0] && euchreEffectiveSuit(before[0].card, question.trump);
  const leftBower = euchreDeck().find(card => isLeftBower(card, question.trump))!;
  const legal = legalEuchreCards(question.hand, before, question.trump);
  const attempted = question.hand.find(card => card.id === selected);
  const played = legal.find(card => card.id === selected);
  const cards = played ? [...before, { seat: 2 as const, card: played }] : before;
  const winner = cards.length === 4 ? euchreTrickWinner(cards, question.trump) : undefined;
  const effective = attempted && euchreEffectiveSuit(attempted, question.trump);
  const bowerRule = `${formatCardLabel(leftBower)} counts as ${euchreSuitNames[question.trump].toLowerCase()}, not ${euchreSuitNames[leftBower.suit].toLowerCase()}.`;
  const explanation = attempted ? !played
    ? `${formatCardLabel(attempted)} counts as ${euchreSuitNames[effective!].toLowerCase()} and cannot follow here. ${bowerRule} Legal choices: ${legal.map(formatCardLabel).join(", ")}.`
    : `${formatCardLabel(played)} is legal. ${bowerRule} ${winner === undefined ? "The trick is still in progress." : `${euchreSeatNames[winner]} wins and leads next.`}`
    : undefined;
  return {
    tableCards: cards.map(play => ({ seat: trickTakingSeats[play.seat], card: play.card })),
    playedCardId: played?.id,
    winningCardId: winner === undefined ? undefined : cards.find(play => play.seat === winner)?.card.id,
    summary: [
      { label: "Trump", value: suitSymbol(question.trump) },
      { label: "Led", value: led ? suitSymbol(led) : "—" },
      { label: "Left bower", value: `${formatCardLabel(leftBower)} → ${suitSymbol(question.trump)}` },
      { label: "Winner", value: winner === undefined ? "—" : euchreSeatNames[winner] }
    ],
    explanation
  };
}
export const euchreExerciseGroups = (question: EuchreQuestion): DecisionReview["groups"] => [
  ...(question.upcard ? [{ label: question.round === 2 ? "Turned-down upcard" : "Upcard", cards: [question.upcard] }] : []),
  ...(question.trick?.length ? [{ label: "Table before your choice", cards: question.trick.map(play => play.card),
    captions: Object.fromEntries(question.trick.map((play, index) => [play.card.id, `${euchreSeatNames[play.seat]}${index === 0 ? " (led)" : ""}`])) }] : []),
  ...(question.hand.length ? [{ label: question.kind === "discard" ? "Your six cards after pickup" : "Your cards", cards: question.hand }] : [])
];
export const euchreExerciseReviewGroups = (question: EuchreQuestion) => euchreExerciseGroups(question).map(group => ({
  ...group, preserveOrder: true,
  cards: group.captions ? group.cards : sortCardsForDisplay(group.cards, compareEuchreCards(question.trump))
}));
