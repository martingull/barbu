import type { SpadesBidState } from "../../domain/spadesBidding";
import type { Seat } from "../../domain/types";
import { spadesBooksForSide, spadesPlayerSideSeats } from "../../domain/spadesScoring";
import type { DrillStep } from "../drillDecision";
import { withTrickOutcomeSummary } from "../trickOutcomeSummary";

export type SpadesBagPosition = { bids: SpadesBidState; tricks: Record<Seat, number> };

// Ten tricks have been played in each reduced teaching position.
export const spadesBagPositions = {
  needBook: { bids: { You: 3, Tutor: 2, Left: 4, Right: 4 }, tricks: { You: 2, Tutor: 2, Left: 3, Right: 3 } },
  covered: { bids: { You: 3, Tutor: 2, Left: 4, Right: 4 }, tricks: { You: 3, Tutor: 2, Left: 3, Right: 2 } },
  protectNil: { bids: { You: 5, Tutor: 0, Left: 4, Right: 4 }, tricks: { You: 5, Tutor: 0, Left: 3, Right: 2 } }
} satisfies Record<string, SpadesBagPosition>;

export const spadesBagPracticePositions = [spadesBagPositions.covered, spadesBagPositions.covered, spadesBagPositions.protectNil];

export function withSpadesBagSummary<T extends DrillStep>(step: T, position: SpadesBagPosition): T {
  return withTrickOutcomeSummary(step, outcome => {
    const tricks = { ...position.tricks };
    if (outcome) tricks[outcome.winner.seat]++;
    const books = spadesBooksForSide(tricks, position.bids, spadesPlayerSideSeats);
    return [
      { label: "Side bid", value: String(books.bid) },
      { label: "Books", value: String(books.won) },
      { label: "Hand bags", value: String(books.extra) },
      { label: "North nil", value: position.bids.Tutor > 0 ? "Not bid" : tricks.Tutor > 0 ? "Failed" : "Intact" }
    ];
  }, "S");
}
