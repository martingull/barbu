import type { Seat } from "./types";

// The identifiers are persisted; the names describe fixed table positions.
export const compassSeatNames = ["North", "East", "South", "West"] as const;
export const compassSeatLabels = {
  Tutor: compassSeatNames[0],
  Right: compassSeatNames[1],
  You: compassSeatNames[2],
  Left: compassSeatNames[3]
} satisfies Record<Seat, string>;
