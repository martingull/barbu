import type { GuidedCardOutcome } from "../domain/types";
import type { DrillResult } from "./drillDecision";
import type { PlayBarbuAttempt } from "./drillReview";

const storedReasons = {
  followed_suit: true, void_discard: true, avoided_penalty: true, captured_penalty: true,
  won_clean_trick: true, off_suit: true, illegal_lead: true, trick_winner: true,
  meld_count: true, meld_risk: true, contract_target: true, bid_selection: true, pass_selection: true, trump_selection: true, rules_check: true
} satisfies Record<DrillResult["reason"], true>;

type StoredAttempt = Omit<PlayBarbuAttempt, "results"> & {
  results: (Omit<DrillResult, "outcome" | "reason"> & { outcome: string; reason?: string })[];
};

export function normalizePlayBarbuHistory(history: StoredAttempt[]): PlayBarbuAttempt[] {
  return history.map((attempt) => ({
    ...attempt,
    results: attempt.results.map((result) => {
      const outcome = normalizeStoredOutcome(result.outcome);

      return {
        ...result,
        outcome,
        reason: normalizeStoredReason(result.reason, outcome),
        clean: outcome === "good"
      };
    })
  }));
}


function normalizeStoredOutcome(outcome: string): GuidedCardOutcome | "illegal" {
  if (outcome === "best" || outcome === "safe" || outcome === "forced" || outcome === "good") {
    return "good";
  }

  if (outcome === "risky" || outcome === "penalty" || outcome === "illegal") {
    return outcome;
  }

  return "risky";
}


function normalizeStoredReason(reason: string | undefined, outcome: GuidedCardOutcome | "illegal"): DrillResult["reason"] {
  if (reason && Object.hasOwn(storedReasons, reason)) return reason as DrillResult["reason"];

  if (outcome === "illegal") {
    return "off_suit";
  }

  if (outcome === "penalty") {
    return "captured_penalty";
  }

  return outcome === "risky" ? "won_clean_trick" : "followed_suit";
}
