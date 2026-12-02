import type { GameDefinition } from "./gameRegistry";
import type { GameReference } from "./referenceCatalog";
import { createGameTableDefinition, type LearnPathStep } from "./tableFactory";

export const tarotTrumpStep = {
  id: "tarot-follow-or-trump", action: "trumping",
  title: "Trump and overtrump",
  summary: "Follow the led suit first. If you run out of it, know when to play a numbered trump."
} as const;

export const tarotTopics = {
  deck: { id: "tarot-deck", title: "Meet the 78 cards", summary: "Recognise suited cards, numbered trumps and the Excuse." },
  table: { id: "tarot-table", title: "One against three", summary: "Meet the taker and defenders, and see how the cards are dealt." },
  trick: { id: "tarot-first-trick", title: "Find the trick winner", summary: "Work out which card wins and who leads next." },
  follow: { id: "tarot-follow-suit", title: "Follow the led suit", summary: "Find which cards you can play when a suit is led." },
  trumping: tarotTrumpStep,
  excuse: { id: "tarot-excuse", title: "Play the Excuse", summary: "Use the special card without changing which suit was led." },
  auction: { id: "tarot-auction", title: "Bid or pass", summary: "Read the calls in order and see how a taker is chosen." },
  dog: { id: "tarot-dog", title: "Pick up the chien", summary: "Know who gets the six cards and which ones can be put aside." },
  points: { id: "tarot-card-points", title: "Count the card points", summary: "Add the values of the cards you captured, including half points." },
  bouts: { id: "tarot-bouts", title: "Find the target with bouts", summary: "Find the three key cards and see how they change the target." },
  settlement: { id: "tarot-settlement", title: "Work out the deal score", summary: "Turn card points and the contract into scores for all four seats." }
} as const;

export type TarotLessonAction = keyof typeof tarotTopics;
const learnSteps: LearnPathStep<TarotLessonAction>[] = (Object.keys(tarotTopics) as TarotLessonAction[]).map((action, index) => ({
  ...tarotTopics[action], action, step: String(index + 1), decisionFirst: false
}));
const intro = { eyebrow: "French Tarot", title: "Learn French Tarot", summary: "Start with the cards. Work up to bidding and scoring a deal." };

export const tarotDef: GameDefinition = {
  catalog: { group: "partners-tricks", title: "French Tarot", card: { rank: "K", suit: "D" },
    summary: "One against three, with 21 numbered trumps." },
  table: createGameTableDefinition({
    id: "tarot", title: "French Tarot", family: "Tarot", referenceId: "tarot",
    defaultTab: "learn", availableTabs: ["learn", "play"],
    scorecard: { label: "Tarot scorecard", unitLabel: "Points", objective: "Highest individual score", leaderRule: "high-score" },
    learn: {
      pathAriaLabel: "French Tarot lesson path", pathEyebrow: "Learn", pathTitle: "Learn French Tarot",
      progressAriaLabel: "French Tarot progress", nextSummary: "Learn the cards, then play your way through the rules of a deal.",
      completeSummary: "Put your bidding, trick play and scoring skills to work in a full deal."
    },
    tabIntros: { learn: intro, play: { eyebrow: "Play", title: "Play French Tarot", summary: "Bid for the contract or defend with the other two defenders. Play four scored deals; the highest individual score wins." }, perfect: intro },
    actionsByTab: { play: [{ id: "play-tarot", label: "Play Tarot", destination: "French Tarot deal" }] }
  }),
  learnSteps,
  practiceGroups: [{ id: "tarot-skills", ariaLabel: "French Tarot exercises", eyebrow: "Cards", title: "Try cards", layout: "action-list",
    entries: learnSteps.map(step => ({ ...step, label: step.title, group: "tarot-skills" })) }],
  playTabConfig: { actionAriaLabel: "Tarot play actions", groupAriaLabel: "French Tarot match", groupEyebrow: "Four scored deals", primaryLabel: "Play Tarot" },
  proTabConfig: { featuresAriaLabel: "", headingTitle: "", headingSummary: "" }
};

export const tarotReference: GameReference = {
  id: "tarot", title: "French Tarot", family: "Tarot", baselineLabel: "Four-player French Tarot",
  baseline: "Traditional French Tarot, following the Fédération Française de Tarot rules for four players.",
  overview: "One taker plays against three defenders, trying to collect enough card points in tricks. The number of bouts captured sets the target.",
  sections: [
    { id: "cards", title: "Cards", body: "There are 78 cards: four suits of 14, 21 numbered trumps (atouts), and the Excuse. In each suit the ace is low. The Cavalier is between jack and queen. The bouts, also called oudlers, are trump 1 (the Petit), trump 21 and the Excuse." },
    { id: "deal", title: "Deal and bidding", body: "Four players receive 18 cards each in packets of three. Six form the chien (dog). Each player has one call, pass or a higher bid: Prise, Garde, Garde sans, Garde contre. The highest bidder becomes the taker; the other three defend. If everyone passes, or a player was dealt the Petit as their only trump without the Excuse, the deal is void and the dealer rotates anticlockwise." },
    { id: "chien", title: "The chien and discard", body: "With Prise or Garde, reveal the six cards to everyone. Taker adds them and puts six cards aside, never kings or bouts. Numbered trumps may be discarded only when there are not enough ordinary suited cards; any discarded trumps must be shown. The discarded cards count for the taker. Garde sans keeps the chien hidden and counts it for the taker; Garde contre counts it for the defense." },
    { id: "play", title: "Play", body: "The player to the dealer's right leads the first trick, except when the taker announces a chelem and leads instead. Each player puts one card into a trick. Follow the first suit led if you can. If you cannot, or if trump was led, you must play a trump when able. Beat the highest trump on the table if you can, even a teammate's trump. If you cannot beat it, play any trump you have. Only discard freely if you cannot follow suit or trump. Highest trump wins, otherwise highest card of the led suit. The winner leads next." },
    { id: "excuse", title: "The Excuse", body: "Normally you may play the Excuse instead of following suit or trumping. It does not win an ordinary trick or set the led suit. Before the last trick it stays with its owner's side; if the other side wins, that side receives half a point in compensation. On the final trick it changes sides, except when its side completes a sweep of all eighteen tricks. In such a sweep the leading Excuse wins the final trick." },
    { id: "scoring", title: "Points and bouts", body: "Bouts and kings are worth 4½, queens 3½, cavaliers 2½, jacks 1½, other cards ½. The taker needs 56 points with no bouts, 51 with one, 41 with two, or 36 with all three. The contract adds 25 to the point margin, then multiplies by 1, 2, 4 or 6. The taker receives or pays three times the amount; each defender pays or receives the amount once." },
    { id: "bonuses", title: "Bonuses", body: "Petit au bout adds 10 before the contract multiplier for the side winning the last trick containing trump 1. Before your first card, you may show a poignée (handful) of 10, 13 or 15 trumps for 20, 30 or 40 points to the side making or defeating the contract. A slam (chelem) means winning every trick; announced and made earns 400, announced and missed loses 200, and an unannounced sweep earns 200. Handful and slam bonuses are not multiplied." }
  ],
  contracts: [],
  variants: [{ id: "four-player", title: "Four-deal match", note: "Four scored deals against computer players. Passed-out and void deals do not count. Beginner bidding and card-play heuristics; formal tournament signaling and multiplayer are not modeled." }]
};
