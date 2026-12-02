import { tarotTrumpStep } from "../../games/tarot";
import type { CourseContent } from "../courseTypes";
import { hand, trick, type TarotLessonStep } from "./positions";

export const tarotWorkedTrick = trick("9C", "KC", "4C", "T5");

export const tarotTrumpCourse: CourseContent = {
  id: tarotTrumpStep.id, game: "tarot", pathStepId: tarotTrumpStep.id,
  practiceTarget: { kind: "practice", game: "tarot", action: tarotTrumpStep.action },
  contract: "French Tarot", title: tarotTrumpStep.title,
  concept: {
    heading: "Follow suit first",
    body: "A trick is one card from each player. The first card sets the suit led. If you have that suit, play it; you do not have to beat the other cards in that suit.",
    points: [
      { marker: "Trump", text: "If you cannot follow suit, play a numbered trump if you have one. Any trump beats a suit card." },
      { marker: "Higher", text: "When playing trump, beat the highest trump on the table if you can, even if a teammate played it." },
      { marker: "Lower", text: "If you cannot beat the highest trump, play a lower trump if you have one. Only discard freely when you cannot follow suit or trump." },
      { marker: "Excuse", text: "This special card can normally be played instead. It does not set the suit or win an ordinary trick." }
    ]
  },
  example: {
    heading: "A trump beats the king",
    body: "East leads clubs. South has no clubs but holds trump 5. South must play a trump and wins this trick.",
    sequence: [
      { label: "East", text: "Leads 9C. The others must follow clubs if they can." },
      { label: "North", text: "Plays KC, the highest club." },
      { label: "West", text: "Follows with 4C without having to beat the king." },
      { label: "South", text: "Has no clubs. Trump 5 wins, so South leads next." }
    ],
    ariaLabel: "French Tarot worked trick", tableCards: [], pendingBySeat: {}
  },
  review: {
    heading: "Read the trick in order",
    body: "Check the led suit first, then the highest trump already played.",
    points: [
      { marker: "Suit", text: "Follow suit when you can." },
      { marker: "Trump", text: "If you must trump, beat the highest trump if you can. If you cannot, play a lower trump." },
      { marker: "Discard", text: "Without the led suit or any trump, you may play any card." }
    ]
  }
};

type PlayStep = Extract<TarotLessonStep, { kind: "play" }>;
export const tarotTrumpDecisions = [
  {
    kind: "play",
    title: "Diamonds led",
    prompt: "East led diamonds. Which card can South play?",
    explanation: "You have no diamonds. You must play a trump. Either trump is legal because no trump is on the table yet.",
    trick: trick("9D", "QD", "5D"), hand: hand("3C", "T4", "T11")
  },
  {
    kind: "play",
    title: "A teammate trumps",
    prompt: "East is the taker and led hearts. West is on your defending side and played trump 9. What can South play?",
    explanation: "You have no hearts and can beat trump 9. You must play a higher trump even though West is a teammate.",
    trick: trick("QH", "4H", "T9"), hand: hand("KS", "T6", "T13"),
    followUp: {
      kind: "play",
      title: "Three trumps",
      prompt: "East led trump 8. North played 15 and West played 10. What can South play?",
      explanation: "Check all the trumps, not just the last one played. Trump 12 beats 10 but not 15. Only trump 19 is high enough.",
      trick: trick("T8", "T15", "T10"), hand: hand("T12", "T19", "6C")
    }
  },
  {
    kind: "play",
    title: "A trump lead",
    prompt: "East led trump 8. North played 14 and West played 12. What can South play?",
    explanation: "Neither of your trumps beats 14, but you must still play a trump. Either trump is legal.",
    trick: trick("T8", "T14", "T12"), hand: hand("7C", "T3", "T10")
  }
] satisfies readonly (PlayStep & { followUp?: PlayStep })[];
