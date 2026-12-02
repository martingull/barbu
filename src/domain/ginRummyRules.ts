export const ginScoringProfiles = {
  classic: { knockLimit: 10, ginBonus: 20, undercutBonus: 10, boxBonus: 20, gameBonus: 100 },
  american: { knockLimit: 10, ginBonus: 25, undercutBonus: 25, boxBonus: 25, gameBonus: 100 }
} as const;
export type GinScoringProfile = keyof typeof ginScoringProfiles;
export type GinSettings = { profile: GinScoringProfile };
export const defaultGinSettings: GinSettings = { profile: "classic" };

export function isGinSettings(value: unknown): value is GinSettings {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const settings = value as GinSettings;
  return settings.profile === "classic" || settings.profile === "american";
}
export function ginRulesFor(settings: GinSettings = defaultGinSettings) {
  if (!isGinSettings(settings)) throw Error("Invalid Gin Rummy scoring settings.");
  return { ...ginScoringProfiles[settings.profile], target: 100 as const };
}

export const ginStockExhausted = (stockCount: number) => stockCount <= 2;

// The defender's total must already reflect permitted layoffs (none against gin).
export function scoreGinDeadwood(attacking: number, defending: number, settings: GinSettings = defaultGinSettings) {
  const rules = ginRulesFor(settings);
  if (attacking > rules.knockLimit) throw Error("Knocking requires at most 10 deadwood points.");
  const gin = attacking === 0, undercut = !gin && defending <= attacking;
  return {
    kind: gin ? "gin" as const : undercut ? "undercut" as const : "knock" as const,
    knockerWins: !undercut,
    points: gin ? rules.ginBonus + defending : undercut ? rules.undercutBonus + attacking - defending : defending - attacking
  };
}
