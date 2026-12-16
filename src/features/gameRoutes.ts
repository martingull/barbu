import type { Component } from "svelte";
import { derived, get, readable, type Readable } from "svelte/store";
import { registry } from "../games";
import type { FeatureOptions } from "./savedSessionFeature";
import type { FeatureServices } from "./featureServices";
import type { ContinueGame } from "./catalog/catalogPresentation";
import { createBarbuFeature } from "./barbu/barbuFeature";
import { createHeartsFeature } from "./hearts/heartsFeature";
import { createWhistFeature } from "./whist/whistFeature";
import { createSpadesFeature } from "./spades/spadesFeature";
import { createBridgeFeature } from "./bridge/bridgeFeature";
import { createGinRummyFeature } from "./gin-rummy/ginRummyFeature";
import { createCanastaFeature } from "./canasta/canastaFeature";
import { createEuchreFeature } from "./euchre/euchreFeature";
import { createCribbageFeature } from "./cribbage/cribbageFeature";
import { createBeloteFeature } from "./belote/beloteFeature";
import { createTarotFeature } from "./tarot/tarotFeature";
import { savedPlayBarbuRunSummary } from "../persistence/barbuSave";
import { savedHeartsRunSummary } from "../persistence/heartsSave";
import { savedWhistRunSummary } from "../persistence/whistSave";
import { savedSpadesRunSummary } from "./spades/spadesPresentation";
import { savedBridgeRunSummary } from "./bridge/bridgePresentation";
import { createAppSettings } from "./settings/appSettings";
import { opponentProfilePresentation } from "../presentation/opponentProfiles";

type Tab = "learn" | "play";
type Controller<S> = Readable<{ saved: S | null }> & {
  openTable(tab?: Tab): void;
  resume(): void;
  start(): Promise<void>;
};

// The concrete controller and screen are paired by match() before the router erases their types.
type Screen = { default: Component<any> };
type Route = {
  id: string;
  load: () => Promise<Screen>;
  props: object;
  saved: Readable<ContinueGame | null>;
  open: (tab?: Tab) => void;
  resume?: () => void;
  previewPlay?: () => void;
};

function match<S extends { savedAt: string }, F extends Controller<S>>(
  id: string, feature: F & Readable<{ saved: S | null }>,
  load: () => Promise<{ default: Component<FeatureServices & { feature: F }> }>,
  summary: (save: NoInfer<S>) => string, options: { previewPlay?: boolean } = {}
): Route {
  const definition = registry.get(id);
  if (!definition) throw Error("Missing table definition: " + id);
  const { title } = definition.catalog;
  return { id, load, props: { feature }, open: feature.openTable, resume: feature.resume,
    saved: derived<Readable<{ saved: S | null }>, ContinueGame | null>(feature, ({ saved }) => saved ? { id, title, savedAt: saved.savedAt, summary: summary(saved) } : null),
    previewPlay: options.previewPlay ? () => { if (get(feature).saved) feature.resume(); else void feature.start(); } : undefined };
}

export function createGameRoutes(options: FeatureOptions, settings = createAppSettings(options.storage)) {
  const routes: Route[] = [
    match("barbu", createBarbuFeature(options, settings.haptics, settings.pace.barbu), () => import("./barbu/BarbuGame.svelte"),
      save => `${savedPlayBarbuRunSummary(save)} · ${opponentProfilePresentation(save.opponentProfile).difficulty}`),
    match("hearts", createHeartsFeature(options, settings.haptics, settings.pace.hearts), () => import("./hearts/HeartsGame.svelte"),
      save => `${savedHeartsRunSummary(save)} · ${opponentProfilePresentation((save.fullHand ?? save.heartsPassingHand)?.heartsOpponentProfile).difficulty}`),
    match("whist", createWhistFeature(options, settings.haptics, settings.pace.whist), () => import("./whist/WhistGame.svelte"),
      save => `${savedWhistRunSummary(save)} · ${opponentProfilePresentation(save.fullHand.opponentProfile).difficulty}`),
    match("spades", createSpadesFeature(options, settings.haptics, settings.pace.spades), () => import("./spades/SpadesGame.svelte"),
      savedSpadesRunSummary),
    match("bridge", createBridgeFeature(options, settings.haptics, settings.pace.bridge), () => import("./bridge/BridgeGame.svelte"),
      savedBridgeRunSummary),
    match("gin-rummy", createGinRummyFeature(options, settings.haptics), () => import("./gin-rummy/GinRummyGame.svelte"),
      s => `Hand ${s.handNumber}, You ${s.scores[0]} - ${opponentProfilePresentation(s.opponentProfile).name} ${s.scores[1]} · ${opponentProfilePresentation(s.opponentProfile).difficulty}`),
    match("canasta", createCanastaFeature(options, settings.haptics), () => import("./canasta/CanastaGame.svelte"),
      s => `Hand ${s.handNumber}, Us ${s.scores[0]} - Them ${s.scores[1]} · ${opponentProfilePresentation(s.opponentProfile).difficulty}`),
    match("euchre", createEuchreFeature(options, settings.haptics, settings.pace.euchre), () => import("./euchre/EuchreGame.svelte"),
      s => `Hand ${s.handNumber}, Your side ${s.scores[0]} - Opponents ${s.scores[1]} · ${opponentProfilePresentation(s.opponentProfile).difficulty}`, { previewPlay: true }),
    match("cribbage", createCribbageFeature(options, settings.haptics), () => import("./cribbage/CribbageGame.svelte"),
      s => `Hand ${s.handNumber}, You ${s.scores[0]} - ${opponentProfilePresentation(s.opponentProfile).name} ${s.scores[1]} · ${opponentProfilePresentation(s.opponentProfile).difficulty}`, { previewPlay: true }),
    match("belote", createBeloteFeature(options, settings.haptics, settings.pace.belote), () => import("./belote/BeloteGame.svelte"),
      s => `Deal ${s.handNumber}, Your side ${s.scores[0]} - Opponents ${s.scores[1]} · ${opponentProfilePresentation(s.opponentProfile).difficulty}`),
    { id: "card-counting", load: () => import("./card-counting/CardCountingGame.svelte"),
      props: { haptics: settings.haptics }, saved: readable(null), open: () => {} }
  ];
  if (import.meta.env?.DEV) routes.push(match("tarot", createTarotFeature(options), () => import("./tarot/TarotGame.svelte"),
    s => `Deal ${s.dealNumber}, you ${s.scores.You} points`));
  const byId = new Map(routes.map(route => [route.id, route]));
  if (byId.size !== routes.length || byId.size !== registry.getAll().length || registry.getAll().some(def => !byId.has(def.table.id))) {
    throw Error("Every registered table must have exactly one screen.");
  }
  return { get: (id: string) => byId.get(id), saves: derived(routes.map(route => route.saved), values => values) };
}
