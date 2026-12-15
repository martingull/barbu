import { heartsMemoryAnswer, heartsMemoryEvidence, heartsMemoryVoid, type HeartsMemoryPosition } from "../../domain/heartsMemoryChallenge";
import { formatCardLabel } from "../../presentation/cardDisplay";
import { scoreSeatLabel } from "../../presentation/scorePresentation";
import { suitNames } from "./countingPresentation";

export function heartsMemoryCopy(position: HeartsMemoryPosition) {
  const [high, low] = position.hands.You.map(formatCardLabel);
  const evidence = heartsMemoryEvidence(position);
  if (position.kind === "safe-suit") {
    const clue = heartsMemoryVoid(position)!;
    const safe = formatCardLabel(position.hands.You.find(card => card.id === heartsMemoryAnswer(position))!);
    return {
      subject: "Compare two leads",
      watch: "Watch which suit someone cannot follow.",
      clue: "The queen is gone, but a heart is still out. Everyone can still follow the suit that all four players followed.",
      question: "Which ace wins without risking a heart?",
      explanation: `${scoreSeatLabel(clue.play.seat)} discarded ${formatCardLabel(clue.play.card)} on ${suitNames[clue.suit]}. That player could discard a heart again. Lead ${safe}: everyone can follow.`
    };
  }
  if (position.kind === "moon") return {
    subject: "Stop a moon",
    watch: "Remember who takes the heart. Taking all 26 points is called shooting the moon.",
    clue: "Before these tricks, East had taken all 24 points played so far.",
    question: "East is winning. Do you take the last heart or play low?",
    explanation: evidence?.seat === "Right"
      ? `East won the first heart. Play ${high} to take the last point and stop East shooting the moon.`
      : `West took a heart, so East can no longer take all 26 points. Play ${low} and let East take the last point.`
  };
  if (position.kind === "queen") return {
    subject: "Track the queen",
    watch: "The queen of spades costs 13 points. Watch for it.",
    clue: "On your next lead, everyone can still follow spades.",
    question: "Which spade should you lead?",
    explanation: evidence
      ? `The queen fell on trick 1. With everyone following spades, ${high} wins cleanly and gets a high card out of your hand.`
      : `The queen did not appear. Lead ${low} to let someone else win. ${high} could take the queen and its 13 points.`
  };
  if (position.kind === "void") return {
    subject: "Spot the discard",
    watch: "Watch for a player who cannot follow spades.",
    clue: "The queen is already gone, but hearts are still out.",
    question: `Who showed they can discard a heart if you lead ${high}?`,
    explanation: `${scoreSeatLabel(evidence!.seat)} played ${formatCardLabel(evidence!.card)} when spades were led. They have no spades left and could discard a heart onto your ace.`
  };
  return {
    subject: "Track the last heart",
    watch: "One heart was still out before these two tricks. Watch for it.",
    clue: "The queen is gone. At least one opponent can follow clubs on your next lead.",
    question: "Which club should you lead?",
    explanation: evidence
      ? `${formatCardLabel(evidence.card)} was the last heart. ${high} now wins without taking points and gets a high club out of your hand.`
      : `The last heart is still out. ${scoreSeatLabel(heartsMemoryVoid(position)!.play.seat)} showed they have no clubs and could discard a heart on ${high}. Lead ${low} instead.`
  };
}
