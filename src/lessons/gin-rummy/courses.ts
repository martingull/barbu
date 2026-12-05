import type { CourseContent } from "../courseTypes";
import { ginTopics, ginSkillId } from "../../games/ginRummy";
import { ginCards, ginHasInteractiveExample } from "./exercises";
import { defaultGinSettings, ginRulesFor, type GinSettings } from "../../domain/ginRummyRules";

export function ginCoursesFor(settings: GinSettings = defaultGinSettings): CourseContent[] {
  const rules = ginRulesFor(settings);
  const content = {
    melds: { heading: "Build combinations in your hand.", body: "You and Barbu get ten cards each. Take turns drawing one card and discarding one. A complete set or run is a meld; unmatched cards are deadwood. Aim for low deadwood so you can end the hand.",
      points: ["A set contains three or four cards of the same rank.", "A run has three or more consecutive cards of one suit. Aces are low.", "Each card belongs to one meld. Aces count 1; pictures count 10."],
      example: "The club sequence is a run. Keep it together when choosing your discard.", cards: "3C 4C 5C", review: "Keep complete melds and reduce the value of unmatched cards." },
    deadwood: { heading: "Only unmatched cards count.", body: "First set aside complete sets and runs. Add the values of the cards left over: that total is your deadwood.",
      points: ["A meld needs at least three cards. Two consecutive cards do not count as a run.", "Aces count 1; number cards their face value; jacks, queens and kings count 10.", "Each card can belong to only one meld."],
      example: "In this four-card fragment, the three sevens form a set worth zero. The unmatched 2D adds two deadwood points.", cards: "7C 7D 7H 2D", review: "Find the melds first, then count only the unmatched cards." },
    draw: { heading: "Draw one, discard one.", body: "The upcard is known; the stock is a hidden draw. Keep ten cards after your turn.",
      points: ["The non-dealer may take or pass the opening upcard. The dealer gets the next choice.", "If both pass, the non-dealer must draw from the stock.", "A card taken from the discard pile cannot be discarded again on that turn."],
      example: "Holding 3C and 4C, the face-up 5C completes a run. Take it and discard a different card.", cards: "3C 4C 5C", review: "Take useful upcards, but do not give away good combinations for an unhelpful card." },
    turn: { heading: "Put the whole turn together.", body: "Start with ten cards, draw one, then discard one. Your next decision uses the cards you actually kept.",
      points: ["Choose a draw using only your hand and the visible upcard. The stock card is unknown until you draw it.",
        "With eleven cards, choose a discard that keeps your melds and reduces deadwood. A taken upcard must stay this turn.",
        "Finish with ten cards. Set aside the complete melds, then count the unmatched cards."],
      example: "Take 5C to complete 3C-4C-5C. Then discard an unmatched high card and count the ten cards left. A stock draw may give a different hand.",
      cards: "3C 4C 5C KS", review: "Judge the draw before seeing the stock. Count deadwood only after your discard." },
    knock: { heading: "A knock ends the hand.", body: "Choose your discard, then count the ten cards you would keep. With ten or fewer unmatched points you may knock instead of continuing.",
      points: ["More than 10: keep playing. Exactly 10 is allowed.", "From 1 to 10: you may knock. Zero is the special finish called gin.", "Knocking is optional, and it does not guarantee that you win the hand."],
      example: "This fragment has a set and an unmatched 2D. If the other six cards in your hand also form melds, you have two deadwood points: a knock is allowed, but gin is not.", cards: "7C 7D 7H 2D", review: "Count after your proposed discard. A legal knock can still be beaten if Barbu finishes with equal or fewer unmatched points." },
    gin: { heading: "Every remaining card belongs.", body: "Go gin by discarding your eleventh card and leaving all ten remaining cards in sets or runs. There must be zero deadwood.",
      points: ["A run may be longer than three cards. Four cards can belong to one run.", "Even a single unmatched ace means one point: that is not gin.", `In this scoring profile, gin earns Barbu's deadwood plus ${rules.ginBonus}, with no layoffs.`],
      example: "All four clubs belong to one run, so this fragment adds zero deadwood. A complete gin hand also needs every other remaining card to belong to a meld.", cards: "AC 2C 3C 4C", review: "Gin is about every card, not just having several good melds. Choose the final discard without breaking a combination." },
    settlement: { heading: "A knock is not a guaranteed win.", body: "After a knock, the defender forms melds and may add unmatched cards to the knocker's melds. Only the remaining deadwood counts.",
      points: ["Lay off onto a complete meld, not onto the knocker's unmatched cards. No layoffs against gin.", "If the defender has more deadwood, the knocker scores the difference.", `If the defender has equal or less deadwood, the defender undercuts and scores the difference plus ${rules.undercutBonus} in this scoring profile.`],
      example: "Barbu knocks with 3C-4C-5C exposed. Your unmatched 6C can extend that run and leaves your deadwood. Both hands are exposed in the exercises because the knock has already happened.", cards: "3C 4C 5C 6C", review: `Count after layoffs. Equal deadwood is an undercut, not a draw. The extra ${rules.undercutBonus} belongs to the defender.` },
    overlap: { heading: "Choose the arrangement, not just the first meld.", body: "One card may fit several combinations. It can only count in one of them. Look at the whole hand before discarding.",
      points: ["A card shared by a set and a run cannot count twice.", "A longer run may be worth keeping even if it breaks a set.", "Four matching cards may be divided into a set of three and a card used in a run."],
      example: "The 7♣ fits both the club run and the sevens. Keeping the run may remove more deadwood than keeping the set, depending on the rest of the hand.",
      cards: "5C 6C 7C 8C 7D 7H", review: "Compare the complete arrangements, then select the discard that minimizes unmatched points." },
    connections: { heading: "Keep pairs with more ways to improve.", body: "Two cards do not yet make a meld. Some unfinished combinations have more possible completing cards than others.",
      points: ["Two adjacent middle ranks can often be extended at either end.", "A gap needs the missing middle card. A pair of matching ranks has two possible remaining suits.", "Exclude cards already in your hand or known to be unavailable. A possible draw is not a promise."],
      example: "5♣–6♣ can become a run with 4♣ or 7♣. 8♦–10♦ needs exactly 9♦. If all three are unseen, the first pair has two possibilities rather than one.",
      cards: "5C 6C 8D 10D", review: "Count the remaining ways to complete a pair before deciding which unfinished combination to keep." },
    defence: { heading: "Notice which cards Barbu takes.", body: "An opponent's face-up pickup is public information. It may signal a developing set or run, even though the rest of the opponent's hand is hidden.",
      points: ["A discarded card of the same rank could help form a set.", "Cards close together in one suit could help form a run.", "When two discards leave equal deadwood, prefer the one less directly connected to a known pickup. This is a precaution, not a guarantee."],
      example: "Barbu takes K♦. Discarding K♣ might help him build a set of kings. If Q♠ leaves the same deadwood, it has no direct meld connection to that pickup.",
      cards: "KD KC QS", review: "Watch public pickups as well as your own melds. Do not assume you know the hidden hand." },
    "finish-score": { heading: "Know what a winning finish earns.", body: "Only one player scores each completed hand. The way the hand ends determines whether any bonus or layoff applies.",
      points: ["A successful ordinary knock scores the difference in deadwood after the defender's permitted layoffs.",
        `Gin scores all defending deadwood plus ${rules.ginBonus}; the defender cannot lay off.`,
        `An undercut is different: the defender wins and adds ${rules.undercutBonus}. Reach ${rules.target} hand points before adding end-of-game bonuses.`],
      example: "If you knock with 2 deadwood and Barbu has 12 after layoffs, you score 10. If you go gin and Barbu has 12, you score 12 plus the gin bonus.",
      cards: "2D QC AD AH", review: "Identify the type of finish before counting the difference and any bonus." },
    "knock-timing": { heading: "A legal knock is a decision, not an obligation.",
      body: "Knock to settle the hand now, or wait for another chance to improve. A low deadwood count reduces the number of totals that can undercut you, but Barbu's hand is hidden.",
      points: ["Knocking with 1–10 deadwood stops the hand before another turn.", "Waiting may let you reach gin, but Barbu can also improve or finish first.",
        "After a knock, equal or lower defending deadwood wins the undercut. Gin avoids that risk."],
      example: "If the other nine cards form melds and 2♦ is unmatched, you can knock with two points. You might improve to gin by waiting, but the next draw is unknown.",
      cards: "3C 4C 5C 2D", review: "Compare the risk of settling now with the opportunity and risk of waiting. There is no guaranteed best timing from your cards alone." },
    "late-stock": { heading: "The final two stock cards stay unused.",
      body: "Watch the number of cards remaining in the face-down stock. After a draw leaves only two, you still choose a discard; a legal knock or gin can settle the hand on that turn.",
      points: ["With three stock cards, a normal discard passes the turn.", "With two stock cards after drawing, a normal discard ends the hand with no points.",
        "If your deadwood exceeds ten, you cannot knock to rescue the hand. A drawn hand keeps the same dealer."],
      example: "At two stock cards, a hand with 2 deadwood may knock instead of accepting a draw. That is still subject to an undercut.",
      cards: "3C 4C 5C 2D", review: "Count the stock after drawing. Decide whether to settle while a legal finish is still available." },
    "match-pressure": { heading: "The game score changes the stakes.",
      body: `The first player to ${rules.target} hand points wins. The score affects how costly an undercut could be and how many points a winning knock would need.`,
      points: ["A successful knock only adds the deadwood difference after layoffs.",
        `An undercut adds the difference plus ${rules.undercutBonus} to the defender. A gin adds defending deadwood plus ${rules.ginBonus} to the knocker.`,
        "Count toward the target before the end-of-game bonuses. The opponent's deadwood is unknown until the hand ends."],
      example: "At 94–66, six hand points will win the game. If you knock with two deadwood and Barbu ends with eight after layoffs, you earn six. You cannot know that in advance.",
      cards: "2D 8C", review: "Check what a win or undercut could mean for the game score, without treating hypothetical defending points as known." }
  };
  return ginTopics.map(topic => {
    const copy = content[topic.action], points = copy.points.map((text, i) => ({ marker: String(i + 1), text }));
    const id = ginSkillId(topic.id, settings);
    return { id, game: "gin-rummy", pathStepId: id, practiceTarget: { kind: "practice", game: "gin-rummy", action: topic.action },
      contract: "Gin Rummy", title: topic.title, concept: { heading: copy.heading, body: copy.body, points },
      example: { heading: topic.title, body: copy.example, sequence: [{ label: "Notice", text: topic.summary }], ariaLabel: "Gin Rummy example",
        customInteractive: ginHasInteractiveExample(topic.action),
        tableCards: ginCards(copy.cards).map(card => ({ seat: "You", card })), pendingBySeat: {} },
      review: { heading: "Bring it to the table", body: copy.review, points } };
  });
}
export const ginCourses = ginCoursesFor();
