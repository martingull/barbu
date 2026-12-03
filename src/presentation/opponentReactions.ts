import { normalizeOpponentProfile, type OpponentProfile } from "../domain/opponentProfiles";

export type OpponentMatchOutcome = "win" | "tie" | "loss";

const reactions: Record<OpponentProfile, Record<OpponentMatchOutcome, string>> = {
  jack: {
    win: "You won! That calls for a rematch.",
    tie: "A tie for first! Shall we try again?",
    loss: "Not your match today. Let's try another!"
  },
  dame: {
    win: "A fine result. First place is yours.",
    tie: "A shared first place. Well played.",
    loss: "The table had the better score. Take a moment to consider the next match."
  },
  barbu: {
    win: "You beat the table! I'll be ready for the rematch.",
    tie: "A shared victory. Fancy a rematch?",
    loss: "The table got you this time. Another match?"
  }
};

export function opponentMatchReaction(profile: unknown, outcome: OpponentMatchOutcome) {
  return reactions[normalizeOpponentProfile(profile)][outcome];
}
