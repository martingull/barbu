import { normalizeOpponentProfile, type OpponentProfile } from "../domain/opponentProfiles";
import type { LearningCharacterId } from "./learningCharacters";

const profiles: Record<OpponentProfile, { name: string; title: string; difficulty: string; character: LearningCharacterId }> = {
  jack: { name: "Jack", title: "Jack of Clubs", difficulty: "Easy", character: "jack" },
  dame: { name: "Lady", title: "Black Lady", difficulty: "Medium", character: "queen" },
  barbu: { name: "Barbu", title: "Barbu", difficulty: "Hard", character: "barbu" }
};

export function opponentProfilePresentation(profile: unknown) {
  return profiles[normalizeOpponentProfile(profile)];
}
