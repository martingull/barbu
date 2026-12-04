import type { FullHandState } from "../domain/types";
import { isBarbuTrickContract } from "../domain/barbuRules";
import { hydrateFullHandState } from "../domain/trickTakingHand";
import { trickWinner } from "../domain/trickTakingRules";
import { isSavedTrickHand, record } from "./handSaveValidation";
import { isOpponentProfile } from "../domain/opponentProfiles";

// Trick-hand validation stays separate from Domino's lane-state validation.
export function normalizeBarbuHand(value: unknown): FullHandState | null {
  if (!record(value) || !isBarbuTrickContract(value.contract) || !isSavedTrickHand(value, value.contract)) return null;
  if (value.opponentProfile !== undefined && !isOpponentProfile(value.opponentProfile)) return null;
  const trump = value.contract === "Hearts Trumps" ? "H" : undefined;
  if (value.completedTricks.some(trick => trickWinner(trick.cards, trump)?.seat !== trick.winner)) return null;
  return hydrateFullHandState(JSON.parse(JSON.stringify(value)));
}
