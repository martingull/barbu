import { heartsPoints } from "../../domain/heartsRules";
import { scoreSeatLabel } from "../../presentation/scorePresentation";
import type { DrillStep } from "../drillDecision";
import { withTrickOutcomeSummary } from "../trickOutcomeSummary";

export function withHeartsPenaltySummary<T extends DrillStep>(step: T): T {
  return withTrickOutcomeSummary(step, outcome => {
    const points = outcome?.cards.reduce((sum, play) => sum + heartsPoints(play.card), 0);
    return [
      { label: "Trick winner", value: outcome ? scoreSeatLabel(outcome.winner.seat) : "?" },
      { label: "Your points", value: outcome ? String(outcome.winner.seat === "You" ? points : 0) : "?" },
      { label: "Trick points", value: points === undefined ? "?" : String(points) }
    ];
  });
}
