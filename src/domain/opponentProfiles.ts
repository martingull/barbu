export const opponentProfiles = ["jack", "dame", "barbu"] as const;
export type OpponentProfile = typeof opponentProfiles[number];
export const defaultOpponentProfile: OpponentProfile = "barbu";

export function isOpponentProfile(value: unknown): value is OpponentProfile {
  return opponentProfiles.some(profile => profile === value);
}

export function normalizeOpponentProfile(value: unknown): OpponentProfile {
  return isOpponentProfile(value) ? value : defaultOpponentProfile;
}
