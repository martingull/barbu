import { standardDeck } from "../../domain/deck";
import { heartsPoints, legalHeartsCards } from "../../domain/heartsRules";
import { heartsLearningPass } from "../../domain/heartsLearning";
import { heartsScoredSeatPenalties, heartsMatchTarget } from "../../domain/heartsSession";
import { trickWinner } from "../../domain/trickTakingRules";
import type { PracticeReason, Seat } from "../../domain/types";
import { heartsStrategyTopics, type HeartsStrategyAction } from "../../games/hearts";
import { formatCardLabel, formatCardList } from "../../presentation/cardDisplay";
import { scoreSeatLabel } from "../../presentation/scorePresentation";
import { teachingStages } from "../learningPresentation";
import type { DrillStep } from "../drillDecision";
import type { SeatScores } from "../../domain/trickTakingScore";

type Position = { id: string; hand: string; table?: string; fixedPass?: string; good: string[]; prompt: string; explanation: string;
  played?: string; penalties?: SeatScores; scores?: SeatScores };
const points = (You: number, Tutor: number, Left: number, Right: number): SeatScores => ({ You, Tutor, Left, Right });
export const heartsStrategyPositions: Record<HeartsStrategyAction, [Position[], Position[]]> = {
  "pass-plan": [[
    { id: "empty-clubs", hand: "KC QC JC 2D 5D 9D AD 3S 7S JS 4H 8H KH", fixedPass: "KC QC", good: ["JC"], prompt: "Complete a three-card pass that empties your clubs. K♣ and Q♣ are already chosen. Pick the third card.", explanation: "J♣ removes your last club. Incoming cards may refill the suit, so this void is provisional." },
    { id: "keep-cover", hand: "QS KS AS 2S 5S 3C 7C AC 2D 6D 4H 8H JH", fixedPass: "QS KS", good: ["AS"], prompt: "You have chosen Q♠ and K♠. Complete the plan of passing all three dangerous high spades, keeping the two low ones.", explanation: "A♠ completes the pass. The 2♠ and 5♠ remain as low exits if spades are led." },
    { id: "keep-exit", hand: "AC KC 2C 4C 5C 9C 3D JD AD 4S 8S 5H QH", fixedPass: "AC KC", good: ["AD"], prompt: "Pass A♣ and K♣ to keep the low club sequence. Of your diamonds, remove the highest card and preserve the low exit.", explanation: "A♦ is the third card. Keep 3♦ and the low clubs; they may help you lose the lead." }
  ], [
    { id: "empty-diamonds", hand: "KD QD JD 2C 5C 9C AC 3S 7S JS 4H 8H KH", fixedPass: "KD QD", good: ["JD"], prompt: "K♦ and Q♦ are already chosen for the pass. Complete the plan of removing every diamond.", explanation: "J♦ removes your last diamond until replacements arrive." },
    { id: "keep-cover-again", hand: "QS KS AS 3S 6S 4C 8C KC 3D 7D 5H 9H JH", fixedPass: "KS AS", good: ["QS"], prompt: "A♠ and K♠ are selected. Remove the remaining high spade while keeping both low spades.", explanation: "Q♠ completes the three high-spade pass. Low spades are useful cover; new cards may change the plan." },
    { id: "keep-exit-again", hand: "AD KD 2D 4D 6D 9D 3C JC AC 4S 8S 5H QH", fixedPass: "AD KD", good: ["AC"], prompt: "You selected A♦ and K♦. Preserve low diamonds and the low club by passing your highest club.", explanation: "A♣ removes a high club without giving up your 3♣ exit." }
  ]],
  "spade-safety": [[
    { id: "queen-under-ace", hand: "QS 3S 8D", table: "4S AS JS", good: ["QS"], prompt: "You play last. The ace is winning. Remove the queen while you can do so without taking points yourself. A moon is already impossible.", explanation: "Q♠ stays below A♠ and sends 13 points to Barbu; 3♠ would keep the queen in your hand." },
    { id: "keep-low-spade", hand: "KS 6S 2S", table: "9S QS 4S", good: ["6S"], prompt: "A moon is impossible. Lose under the queen, using the highest safe spade to retain your lowest exit.", explanation: "6♠ stays under Q♠ and keeps 2♠. K♠ would collect the queen." },
    { id: "queen-gone", hand: "AS 2S 7D", table: "9S JS 10S", played: "QS", good: ["AS"], prompt: "Q♠ has already been played. You play last. Choose the high spade you can remove in this point-free trick.", explanation: "A♠ takes no points and removes a high spade. The queen cannot return, though winning puts you on lead." }
  ], [
    { id: "queen-under-king", hand: "QS 2S 8H", table: "5S KS 9S", good: ["QS"], prompt: "A moon is impossible. Play last and unload the queen beneath the king.", explanation: "Q♠ loses to K♠, shedding the 13-point danger." },
    { id: "keep-low-spade-again", hand: "AS 8S 3S", table: "10S QS 4S", good: ["8S"], prompt: "A moon is impossible. Choose the highest spade that loses to the queen and keep your lowest spade.", explanation: "8♠ loses while preserving 3♠; A♠ collects the queen." },
    { id: "queen-gone-again", hand: "KS 3S 9C", table: "8S JS 10S", played: "QS", good: ["KS"], prompt: "The queen is gone. Remove your highest spade on this point-free last-seat trick.", explanation: "K♠ wins a clean trick, leaving 3♠ as a later exit." }
  ]],
  "low-exits": [[
    { id: "highest-loser", hand: "2D 8D KD", table: "4D QD 7H", good: ["8D"], prompt: "A moon is impossible. Play the highest diamond that loses, keeping 2♦ for later.", explanation: "8♦ loses to Q♦. K♦ would take the heart point; 2♦ is a useful low exit." },
    { id: "leave-lead", hand: "2C AC 8H", table: "5C KC 7C", good: ["2C"], prompt: "This trick has no points. Your plan is to leave the next lead with someone else rather than gain control.", explanation: "2♣ leaves Barbu winning. A♣ is legal and clean, but would put you on lead." },
    { id: "use-void", hand: "AH 2D KD", table: "5C KC 9C", good: ["AH"], prompt: "A moon is impossible. No clubs remain in your hand. Shed your dangerous high heart while another player wins.", explanation: "A♥ cannot win a club trick. Keep 2♦ for a later exit and remove a heart that could win later." }
  ], [
    { id: "highest-loser-again", hand: "3C 9C AC", table: "5C KC 6H", good: ["9C"], prompt: "A moon is impossible. Use the highest club that loses and retain your lowest club.", explanation: "9♣ loses to K♣ and keeps 3♣; A♣ would take the point." },
    { id: "leave-lead-again", hand: "3D AD 6H", table: "8D KD 9D", good: ["3D"], prompt: "Leave the next lead elsewhere on this clean trick.", explanation: "3♦ keeps Barbu on lead. A♦ would win a clean trick, which can be useful under a different plan." },
    { id: "use-void-again", hand: "KH 3C KC", table: "5D AD 9D", good: ["KH"], prompt: "A moon is impossible. You are void in diamonds. Remove the high heart safely while retaining your low club.", explanation: "K♥ loses off-suit to A♦ and sends its point away." }
  ]],
  "card-memory": [[
    { id: "promoted-jack", hand: "JC 2C 9D", played: "AC KC QC", good: ["JC"], prompt: "You remember A♣, K♣ and Q♣ are gone. Which club would now win if you led it?", explanation: "J♣ is the highest remaining club; Hearts has no trump. Leading it takes control and could receive penalties." },
    { id: "promoted-spade", hand: "10S 3S 8H", played: "AS KS QS JS", good: ["10S"], prompt: "A♠, K♠, Q♠ and J♠ have gone. Which remaining spade is now guaranteed to win if led?", explanation: "10♠ is now the highest spade. The queen danger is gone, but a void player might discard hearts." },
    { id: "known-void", hand: "3D KD 2C", played: "AD", good: ["3D"], prompt: "A♦ has gone and Right already showed a diamond void. You lead. Choose a low diamond to avoid volunteering the highest remaining diamond.", explanation: "3♦ may lose to another diamond. Right cannot follow, so could discard a penalty. K♦ would win; the low lead is not guaranteed safe." }
  ], [
    { id: "promoted-jack-again", hand: "JD 3D 9C", played: "AD KD QD", good: ["JD"], prompt: "A♦, K♦ and Q♦ are gone. Which diamond is now guaranteed to win on lead?", explanation: "J♦ is promoted to the highest remaining diamond. No trump exists in Hearts." },
    { id: "promoted-nine", hand: "9C 2C 8H", played: "AC KC QC JC 10C", good: ["9C"], prompt: "The ace through ten of clubs are gone. Find the remaining club that must win if led.", explanation: "9♣ is highest now, even though it began as a middle card." },
    { id: "known-void-again", hand: "4C KC 2S", played: "AC", good: ["4C"], prompt: "A♣ is gone. Left has shown a club void. Lead a low club rather than the master king to give another player a chance to win.", explanation: "4♣ may lose. Left could discard danger; leading K♣ would guarantee you win." }
  ]],
  "moon-plan": [[
    { id: "stop-right", hand: "2C KC 8D", table: "5C 3H JC", penalties: points(0,0,0,17), good: ["KC"], prompt: "Right has all 17 points taken so far. Play last and stop a possible moon now, even if it costs you one point.", explanation: "K♣ takes the heart point yourself. Right can no longer collect all 26." },
    { id: "own-moon", hand: "2D AD", table: "7D 9H KD", penalties: points(23,0,0,0), good: ["AD"], prompt: "You have all 23 points so far and are deliberately trying to shoot the moon. Keep that possibility alive on this trick.", explanation: "A♦ takes the heart. You still need the remaining two points; success is not guaranteed." },
    { id: "abandon-moon", hand: "2S AS 8D", table: "5S QS JS", penalties: points(2,1,0,0), good: ["2S"], prompt: "You took two heart points, but Barbu took one. A moon is impossible. Return to avoiding penalties.", explanation: "2♠ loses to Q♠. A♠ would take 13 more points, with no moon bonus possible." }
  ], [
    { id: "stop-right-again", hand: "3D AD 7C", table: "6D 8H KD", penalties: points(0,0,0,18), good: ["AD"], prompt: "Right has every point so far. Stop the possible moon with a winning diamond.", explanation: "A♦ takes one heart point, preventing Right from collecting all 26." },
    { id: "own-moon-again", hand: "3C AC", table: "8C 7H KC", penalties: points(24,0,0,0), good: ["AC"], prompt: "You have all 24 points and are trying for a moon. Take this heart point to keep the plan alive.", explanation: "A♣ wins, taking you to 25 points. You still need the last point." },
    { id: "abandon-moon-again", hand: "3C AC 8D", table: "6C QS JC", penalties: points(4,0,1,0), good: ["3C"], prompt: "Left has already taken a heart. You cannot shoot the moon. Avoid collecting the queen on this trick.", explanation: "3♣ loses to J♣; A♣ would collect the queen." }
  ]],
  "match-pressure": [[
    { id: "end-in-lead", hand: "QS 2H", table: "6C KC 9C", penalties: points(0,0,5,7), scores: points(32,87,48,62), good: ["QS"], prompt: "You are lowest. A moon is impossible. Send enough points to Barbu to reach 100 when the hand finishes.", explanation: "Q♠ brings Barbu to 100. You stay lowest even if you take the last heart." },
    { id: "avoid-ending", hand: "2D AD", table: "6D QH KD", penalties: points(0,4,5,16), scores: points(99,22,30,40), good: ["2D"], prompt: "Only one penalty point remains. Avoid giving yourself that point and ending the match in last place.", explanation: "2♦ loses to K♦. A♦ puts your score at 100." },
    { id: "moon-settlement", hand: "2C AC", table: "6C 7H KC", penalties: points(25,0,0,0), scores: points(75,80,70,60), good: ["AC"], prompt: "You have all 25 points so far. Take the last heart to shoot the moon.", explanation: "A♣ completes the moon: zero for you, 26 for each opponent." }
  ], [
    { id: "end-in-lead-again", hand: "QS 3H", table: "6D KD 9D", penalties: points(0,0,4,8), scores: points(28,88,45,60), good: ["QS"], prompt: "You are lowest and Barbu is winning this trick. Send enough points to end the match after the hand settles.", explanation: "Q♠ takes Barbu to 101. You stay lowest even with the last heart." },
    { id: "avoid-ending-again", hand: "3C KC", table: "6C 8H JC", penalties: points(0,5,7,13), scores: points(99,32,40,45), good: ["3C"], prompt: "The last heart is on the table. Keep it away to avoid ending the match now.", explanation: "3♣ loses to J♣. K♣ puts your score at 100." },
    { id: "moon-settlement-again", hand: "3D AD", table: "6D 8H KD", penalties: points(25,0,0,0), scores: points(70,77,62,60), good: ["AD"], prompt: "You have all 25 points. Take the last heart to complete the moon.", explanation: "A♦ completes the moon: zero for you, 26 for each opponent." }
  ]]
};

const deck = standardDeck();
const cards = (ids = "") => ids ? ids.split(" ").map(id => deck.find(card => card.id === id)!) : [];
const seats: Seat[] = ["Left", "Tutor", "Right"];
const suits = { C: "Clubs", D: "Diamonds", H: "Hearts", S: "Spades" };
const scoreLine = (scores: SeatScores) => Object.entries(scores).map(([seat, value]) => `${scoreSeatLabel(seat as Seat)} ${value}`).join(" · ");
export const isHeartsStrategyAction = (action: string): action is HeartsStrategyAction => Object.hasOwn(heartsStrategyPositions, action);

function strategyStep(action: HeartsStrategyAction, position: Position): DrillStep {
  const full = cards(position.hand), pass = cards(position.fixedPass), hand = full.filter(card => !pass.some(other => other.id === card.id));
  const table = cards(position.table).map((card, index) => ({ seat: seats[index], card }));
  const legal = pass.length ? hand : legalHeartsCards(hand, table[0]?.card.suit, false, true);
  const select = table.length === 0, good = position.good;
  const contextSummary = position.penalties ? Object.entries(position.penalties).map(([seat, value]) => ({
    label: scoreSeatLabel(seat as Seat), value: position.scores ? `${position.scores[seat as Seat]} + ${value}` : String(value)
  })) : undefined;
  const prefix = position.scores ? "Above: match score + hand points. " : position.penalties ? "Above: hand points taken so far. " : "";
  const results = hand.map(card => {
    const rows: { label: string; value: string }[] = [];
    const allowed = legal.includes(card), clean = good.includes(card.id);
    let feedback = !allowed ? `Follow the led suit. Legal cards: ${formatCardList(legal)}.` : clean ? position.explanation : `For this plan: ${position.explanation}`;
    let penalty = 0;
    let reason: PracticeReason | undefined;
    let afterContext: DrillStep["contextSummary"];
    if (allowed && pass.length) {
      const facts = heartsLearningPass(full, [...pass, card].map(item => item.id));
      rows.push({ label: "Pass", value: formatCardList(facts.selected) }, { label: "Voids before receipt", value: facts.emptiedSuits.map(suit => suits[suit]).join(", ") || "None" }, { label: "Low exits kept", value: String(facts.lowExits.length) });
    } else if (allowed && !select) {
      const trick = [...table, { seat: "You" as const, card }], winner = trickWinner(trick)!;
      const total = trick.reduce((sum, play) => sum + heartsPoints(play.card), 0);
      penalty = winner.seat === "You" ? total : 0;
      reason = penalty ? "captured_penalty" : winner.seat === "You" ? "won_clean_trick"
        : card.suit !== table[0].card.suit ? "void_discard" : total ? "avoided_penalty" : "followed_suit";
      if (!position.penalties) rows.push({ label: "Winner", value: scoreSeatLabel(winner.seat) }, { label: "Trick points", value: String(total) });
      else {
        const after = { ...position.penalties, [winner.seat]: position.penalties[winner.seat] + total };
        if (position.scores) {
          const settled = Object.values(after).reduce((a,b) => a+b,0) === 26;
          const scored = settled ? heartsScoredSeatPenalties(after) : after;
          const totals = Object.fromEntries(Object.entries(position.scores).map(([seat, value]) => [seat, value + scored[seat as Seat]])) as SeatScores;
          afterContext = Object.entries(totals).map(([seat, value]) => ({ label: `${scoreSeatLabel(seat as Seat)} ${settled ? "total" : "min"}`, value: String(value) }));
          rows.push({ label: settled ? "Match after hand" : "Minimum match totals", value: scoreLine(totals) },
            { label: "100-point target", value: Math.max(...Object.values(totals)) >= heartsMatchTarget ? "Reached" : settled ? "Not reached" : "Not yet reached" });
          const target = Math.max(...Object.values(totals)) >= heartsMatchTarget;
          feedback += target ? " 100 reached; finish the hand." : settled ? " 100 not reached." : " 100 not yet reached.";
        } else {
          afterContext = Object.entries(after).map(([seat, value]) => ({ label: `${scoreSeatLabel(seat as Seat)} pts`, value: String(value) }));
          rows.push({ label: "Hand points now", value: scoreLine(after) });
        }
      }
      if (!clean || !position.penalties) feedback = `${winner.seat === "You" ? "You win" : `${scoreSeatLabel(winner.seat)} wins`} ${total} point${total === 1 ? "" : "s"}. ${feedback}`;
    }
    return { card, rows, feedback, reason, afterContext, outcome: !allowed ? "risky" as const : clean ? "good" as const : penalty ? "penalty" as const : "risky" as const };
  });
  return { scenarioId: `hearts-${action}-${position.id}`, contract: "Hearts", title: heartsStrategyTopics.find(topic => topic.action === action)!.title,
    contextSummary,
    ...(contextSummary ? { contextSummaryAfterByCard: Object.fromEntries(results.filter(result => result.afterContext).map(result => [result.card.id, result.afterContext!])) } : {}),
    ...(select ? { choiceMode: "select" as const, showTable: false } : {}),
    ...(pass.length ? { referenceHand: { label: "Already selected for passing", cards: pass } } : {}),
    trick: { title: heartsStrategyTopics.find(topic => topic.action === action)!.title, hand, legalCardIds: legal.map(card => card.id), tableBeforeChoice: table, tableAfterChoice: [], pendingBySeat: { You: "Choose your card" },
      beforeResult: prefix + position.prompt, afterResult: position.explanation, emptyExplanation: "Choose a card for this plan.",
      playedExplanations: Object.fromEntries(results.map(result => [result.card.id, result.feedback])), cardOutcomes: Object.fromEntries(results.map(result => [result.card.id, result.outcome])),
      cardReasons: Object.fromEntries(results.filter(result => result.reason).map(result => [result.card.id, result.reason!])) },
    breakdownByCard: Object.fromEntries(results.map(result => [result.card.id, { label: "Hearts decision breakdown", rows: result.rows.length ? result.rows : [{ label: "Chosen card", value: formatCardLabel(result.card) }] }])) };
}

export function heartsStrategySteps(action: HeartsStrategyAction): DrillStep[] {
  const [positions, companions] = heartsStrategyPositions[action];
  return positions.map((position, index) => ({ ...strategyStep(action, position), teaching: { stage: teachingStages[index], guidance: index === 0 ? `Try ${formatCardList(cards(position.good.join(" ")))}.` : index === 1 ? heartsStrategyTopics.find(topic => topic.action === action)!.summary : undefined },
    followUp: { ...strategyStep(action, companions[index]), teaching: { stage: "reinforcement" } } }));
}
