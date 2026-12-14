/// <reference types="vite/client" />
import type { Card } from "../domain/types";
import type { GameAccess } from "./accessPolicy";
import type { PremiumSnapshot } from "../domain/premiumAccess";

const tableModes = ["learn", "guided", "play"] as const;
export const tableTabIds = [...tableModes, "perfect"] as const;
export type TableMode = (typeof tableModes)[number];
export type TableTabId = (typeof tableTabIds)[number];
export type CatalogStatus = "Ready" | "Planned";

export type TableActionDefinition = {
  id: string;
  label: string;
  destination: string;
};

export type TableScorecardDefinition = {
  label: string;
  unitLabel: string;
  objective: string;
  leaderRule: "high-score" | "low-score";
};

export type TableTabIntroDefinition = {
  eyebrow: string;
  title: string;
  summary: string;
  firstDecision?: string;
};

export type TableTabDefinition = {
  id: TableTabId;
  label: string;
  panelId: string;
  intro: TableTabIntroDefinition;
  actions: TableActionDefinition[];
};

export type TableLearnDefinition = {
  pathAriaLabel: string;
  pathEyebrow: string;
  pathTitle: string;
  progressAriaLabel: string;
  nextSummary: string;
  completeSummary: string;
  referenceSummary: string;
  referenceTitle: string;
};

export const gameRulesCopy = {
  referenceTitle: "Game rules",
  referenceSummary: "Read the rules, scoring and variations."
} as const;

export type GameTableDefinition = {
  id: string;
  title: string;
  family: string;
  referenceId: string;
  scorecard: TableScorecardDefinition;
  learn: TableLearnDefinition;
  defaultTab: TableTabId;
  availableTabs?: readonly TableMode[];
  tabs: Record<TableTabId, TableTabDefinition>;
};

type CreateGameTableInput = Omit<GameTableDefinition, "tabs" | "learn"> & {
  learn: Omit<TableLearnDefinition, keyof typeof gameRulesCopy>;
  guided?: { goal: string; firstDecision: string };
  tabIntros: Record<Exclude<TableTabId, "guided">, TableTabIntroDefinition>;
  actionsByTab: Partial<Record<TableTabId, TableActionDefinition[]>>;
};

export type CatalogEntry = {
  id: string;
  family: string;
  title: string;
  status: CatalogStatus;
  access: GameAccess;
  preview?: boolean;
  summary: string;
  card: Pick<Card, "rank" | "suit">;
};

export type LearnPathStep<Action extends string = string> = {
  id: string;
  step: string;
  title: string;
  summary: string;
  action: Action;
  lessonId?: string;
  exerciseAction?: string;
  decisionFirst?: boolean;
  kind?: "mini-hand";
};

export type PracticeEntry<Action extends string = string> = {
  id: string;
  label: string;
  title: string;
  summary: string;
  action: Action;
  group: string;
};

export type PracticeGroupLayout = "action-list" | "entry-grid" | "lesson-grid";

export type PracticeGroup<Action extends string = string> = {
  id: string;
  ariaLabel: string;
  eyebrow: string;
  title: string;
  detail?: string;
  layout: PracticeGroupLayout;
  entries?: PracticeEntry<Action>[];
  lessonSource?: "barbu-fixed-lessons";
};

const tabLabels: Record<TableTabId, string> = {
  learn: "Learn",
  guided: "Guided",
  play: "Play",
  perfect: "Pro"
};

export function createGameTableDefinition({ guided, ...config }: CreateGameTableInput): GameTableDefinition {
  const available = config.availableTabs ?? tableModes;
  if (!available.length || new Set(available).size !== available.length || available.some(tab => !tableModes.includes(tab))) {
    throw Error("Available table tabs must be unique Learn/Guided/Play modes.");
  }
  if (!available.some(tab => tab === config.defaultTab)) {
    throw Error("The default table tab must be available.");
  }
  if (available.includes("guided") && (!guided?.goal.trim() || !guided.firstDecision.trim())) {
    throw Error("Guided hands need a goal and first decision.");
  }
  return {
    ...config,
    learn: { ...config.learn, ...gameRulesCopy },
    tabs: Object.fromEntries(
      tableTabIds.map((tab) => [
        tab,
        {
          id: tab,
          label: tabLabels[tab],
          panelId: `${config.id}-${tab}-panel`,
          intro: tab === "guided"
            ? { eyebrow: "Guided", title: "Guided hand", summary: guided?.goal ?? "", firstDecision: guided?.firstDecision }
            : config.tabIntros[tab],
          actions: config.actionsByTab[tab] ?? []
        }
      ])
    ) as Record<TableTabId, TableTabDefinition>
  };
}

export function tableTabLabel(tab: TableTabId) {
  return tabLabels[tab];
}

export function tableTabsFor(table: GameTableDefinition) {
  return tableModes.filter(tab => !table.availableTabs || table.availableTabs.includes(tab))
    .map(id => ({ ...table.tabs[id], id }));
}

export type CatalogCategory = {
  id: string;
  title: string;
  summary: string;
  entries: CatalogEntry[];
};

export type CatalogAccessContext = { customer?: PremiumSnapshot | null; premiumAvailable?: boolean };

export type CatalogGroup = "hearts-contracts" | "partners-tricks" | "rummy" | "adding-games";
export type CatalogMetadata = Pick<CatalogEntry, "title" | "summary" | "card"> & (
  { group: CatalogGroup; entryTab?: "learn" | "play"; homeTab?: never }
  | { homeTab: string; group?: never; entryTab?: never }
);
