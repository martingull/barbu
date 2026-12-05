import type { Suit } from "../../domain/types";
import { scoreSeatLabel } from "../../presentation/scorePresentation";
import type { DrillStep } from "../drillDecision";
import { withTrickOutcomeSummary } from "../trickOutcomeSummary";

export function withWhistTrumpSummary<T extends DrillStep>(step: T, trump: Suit): T {
  const suit = { S: "Spades", H: "Hearts", C: "Clubs", D: "Diamonds" }[trump];
  return withTrickOutcomeSummary(step, outcome => [
    { label: "Trump", value: suit },
    { label: "Winner", value: outcome ? scoreSeatLabel(outcome.winner.seat) : "?" },
    { label: "Trick for", value: !outcome ? "?" : outcome.winner.seat === "You" || outcome.winner.seat === "Tutor" ? "Your side" : "Opponents" }
  ], trump);
}
