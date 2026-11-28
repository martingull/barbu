<script lang="ts">
  import { onMount } from "svelte";
  import PremiumScreen from "./features/premium/PremiumScreen.svelte";
  import { createPremiumFeature } from "./features/premium/premiumFeature";
  import { nativeBilling } from "./features/premium/nativeBilling";
  import BarbuGame from "./features/barbu/BarbuGame.svelte";
  import BridgeGame from "./features/bridge/BridgeGame.svelte";
  import SpadesGame from "./features/spades/SpadesGame.svelte";
  import HeartsGame from "./features/hearts/HeartsGame.svelte";
  import WhistGame from "./features/whist/WhistGame.svelte";
  import GinRummyGame from "./features/gin-rummy/GinRummyGame.svelte";
  import CanastaGame from "./features/canasta/CanastaGame.svelte";
  import EuchreGame from "./features/euchre/EuchreGame.svelte";
  import { createEuchreFeature } from "./features/euchre/euchreFeature";
  import CribbageGame from "./features/cribbage/CribbageGame.svelte";
  import { createCribbageFeature } from "./features/cribbage/cribbageFeature";
  import BeloteGame from "./features/belote/BeloteGame.svelte";
  import { createBeloteFeature } from "./features/belote/beloteFeature";
  import { isCatalogGameAvailable, isGamePreview } from "./games/tableFactory";
  import { createCanastaFeature } from "./features/canasta/canastaFeature";
  import { createGinRummyFeature } from "./features/gin-rummy/ginRummyFeature";
  import CardCountingGame from "./features/card-counting/CardCountingGame.svelte";
  import { createBarbuFeature } from "./features/barbu/barbuFeature";
  import { createBridgeFeature } from "./features/bridge/bridgeFeature";
  import { createSpadesFeature } from "./features/spades/spadesFeature";
  import { createHeartsFeature } from "./features/hearts/heartsFeature";
  import { createWhistFeature } from "./features/whist/whistFeature";
  import type { LearningEntry } from "./features/featureServices";
  import type { PlayBarbuAttempt } from "./lessons/drillReview";
  import { invoke, isTauri } from "@tauri-apps/api/core";
  import GameCatalog from "./features/catalog/GameCatalog.svelte";
  import { continueGames, type SavedGameId } from "./features/catalog/catalogPresentation";
  import { heartsIntroduction } from "./games/hearts";
  import "./games";
  import { referenceCatalog, type GameReference } from "./games/referenceCatalog";
  import { getCatalogCategories, type ActiveGameTable, type CatalogGameId } from "./games/tableFactory";
  import type { GuidedCardOutcome } from "./domain/types";
  import { createLearningEvidenceStore } from "./persistence/learningEvidence";
  import { recordLearningAttempt } from "./domain/learningEvidence";
  import { recordLearningReview, type ReviewResult } from "./domain/learningReview";
  import type { DrillResult } from "./lessons/drillDecision";
  import { formatCardText } from "./presentation/cardDisplay";

  type AppView = "catalog" | "premium" | "barbuFeature" | "heartsFeature" | "whistFeature" | "spadesFeature" | "bridgeFeature" | "ginFeature" | "canastaFeature" | "euchreFeature" | "cribbageFeature" | "beloteFeature" | "cardCountingFeature" | "reference";
  const premium = createPremiumFeature(nativeBilling);
  onMount(() => {
    void premium.initialize();
    const params = new URL(location.href).searchParams;
    const preview = params.get("preview");
    const previews = { euchre: euchreFeature, cribbage: cribbageFeature };
    if (preview && Object.hasOwn(previews, preview) && isGamePreview(preview)) {
      const feature = previews[preview as keyof typeof previews];
      const seed = Number(params.get("seed"));
      if (params.has("seed") && Number.isSafeInteger(seed) && seed >= 0) practiceSeed = seed;
      openGame(preview);
      if (params.get("tab") !== "learn") {
        feature.resume();
        // start() is explicit when no persisted session exists.
        if (preview === "euchre" ? !$euchreFeature.saved : !$cribbageFeature.saved) void feature.start();
      }
    }
    const refresh = () => { if (document.visibilityState === "visible") void premium.refresh(); };
    const timer = window.setInterval(refresh, 60_000);
    const expiryTimer = window.setInterval(() => premium.tick(), 1_000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(expiryTimer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  });
  $: accessContext = { customer: $premium.customer, premiumAvailable: $premium.available };
  $: catalogCategories = getCatalogCategories(accessContext);
  const privacyPolicyUrl = "https://martingull.github.io/barbu/privacy-policy.html";
  let privacyPolicyError = "";
  let openingPrivacyPolicy = false;
  const progressStorageKey = "barbu.courseProgress.v1";
  const practiceSeedStorageKey = "barbu.practiceSeed.v1";
  const playBarbuHistoryStorageKey = "barbu.playHistory.v1";
  const maxStoredPlayBarbuAttempts = 8;
  const cleanDrillOutcomes: Array<GuidedCardOutcome | "illegal"> = ["good"];

  let appView: AppView = "catalog";
  let activeGameTable: ActiveGameTable = "barbu";
  let activeReferenceId = referenceCatalog[0].id;
  let practiceSeed = loadPracticeSeed();
  let completedPathSteps = loadCourseProgress();
  const evidenceStore = createLearningEvidenceStore(() => typeof localStorage === "undefined" ? undefined : localStorage);
  let learningEvidence = evidenceStore.load()?.skills ?? {};
  let playBarbuHistory = loadPlayBarbuHistory();
  let barbuEntry: LearningEntry | undefined;
  let heartsEntry: LearningEntry | undefined;
  let barbuFixedSurface = false;
  let whistFixedSurface = false;
  let heartsFixedSurface = false;
  let spadesFixedSurface = false;
  let bridgeFixedSurface = false;
  let cardCountingFixedSurface = false;
  let ginFixedSurface = false;
  let canastaFixedSurface = false;
  let euchreFixedSurface = false;
  let cribbageFixedSurface = false;
  let beloteFixedSurface = false;
  const services = { storage: () => typeof localStorage === "undefined" ? undefined : localStorage, nextSeed: usePracticeSeed };
  const barbuFeature = createBarbuFeature(services);
  const whistFeature = createWhistFeature(services);
  const heartsFeature = createHeartsFeature(services);
  const spadesFeature = createSpadesFeature(services);
  const bridgeFeature = createBridgeFeature(services);
  const ginFeature = createGinRummyFeature(services);
  const canastaFeature = createCanastaFeature(services);
  const euchreFeature = createEuchreFeature(services);
  const cribbageFeature = createCribbageFeature(services);
  const beloteFeature = createBeloteFeature(services);
  const playFeatures = { barbu: barbuFeature, hearts: heartsFeature, whist: whistFeature, spades: spadesFeature, bridge: bridgeFeature, "gin-rummy": ginFeature, canasta: canastaFeature, euchre: euchreFeature, cribbage: cribbageFeature, belote: beloteFeature };
  $: savedGames = continueGames({ barbu: $barbuFeature.saved, hearts: $heartsFeature.saved,
    whist: $whistFeature.saved, spades: $spadesFeature.saved, bridge: $bridgeFeature.saved, "gin-rummy": $ginFeature.saved, canasta: $canastaFeature.saved, euchre: $euchreFeature.saved, cribbage: $cribbageFeature.saved, belote: $beloteFeature.saved }, accessContext);
  $: gameAccessBlocked = appView !== "catalog" && appView !== "premium" && appView !== "reference"
    && !isCatalogGameAvailable(activeGameTable, accessContext);
  $: activeReference = referenceCatalog.find(reference => reference.id === activeReferenceId) ?? referenceCatalog[0];
  $: activeReferenceIsBarbu = activeReference.id === "barbu";
  $: heartsIntroductionComplete = completedPathSteps[heartsIntroduction.id] === true;

  function loadCourseProgress() {
    try {
      if (typeof localStorage === "undefined") return {};
      const storedProgress = localStorage.getItem(progressStorageKey);
      return storedProgress ? (JSON.parse(storedProgress) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  }


  function saveCourseProgress(nextProgress: Record<string, boolean>) {
    completedPathSteps = nextProgress;

    try {
      if (typeof localStorage !== "undefined") localStorage.setItem(progressStorageKey, JSON.stringify(nextProgress));
    } catch { /* Progress remains available for this session. */ }
  }

  function resetCourseSteps(ids: string[]) {
    const resetIds = new Set(ids);
    saveCourseProgress(Object.fromEntries(Object.entries(completedPathSteps).filter(([id]) => !resetIds.has(id))));
    learningEvidence = Object.fromEntries(Object.entries(learningEvidence).filter(([id]) => !resetIds.has(id)));
    persistLearningEvidence();
  }

  function completeCourseStep(id: string, results: DrillResult[] = []) {
    saveCourseProgress({ ...completedPathSteps, [id]: true });
    if (!results.length) return;
    learningEvidence = recordLearningAttempt(learningEvidence, id, results);
    persistLearningEvidence();
  }

  function persistLearningEvidence() {
    try { evidenceStore.write({ version: 1, skills: learningEvidence }); }
    catch { /* Evidence remains available in this session when storage is blocked. */ }
  }

  function completeLearningReview(results: ReviewResult[]) {
    learningEvidence = recordLearningReview(learningEvidence, results);
    persistLearningEvidence();
  }


  function loadPlayBarbuHistory(): PlayBarbuAttempt[] {
    try {
      if (typeof localStorage === "undefined") return [];
      const storedHistory = localStorage.getItem(playBarbuHistoryStorageKey);
      return storedHistory ? normalizePlayBarbuHistory(JSON.parse(storedHistory) as PlayBarbuAttempt[]) : [];
    } catch {
      return [];
    }
  }


  function normalizePlayBarbuHistory(history: PlayBarbuAttempt[]) {
    return history.map((attempt) => ({
      ...attempt,
      results: attempt.results.map((result) => {
        const outcome = normalizeStoredOutcome(result.outcome);

        return {
          ...result,
          outcome,
          reason: normalizeStoredReason(result.reason, outcome),
          clean: cleanDrillOutcomes.includes(outcome)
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
    if (
      reason === "followed_suit" ||
      reason === "void_discard" ||
      reason === "avoided_penalty" ||
      reason === "captured_penalty" ||
      reason === "won_clean_trick" ||
      reason === "off_suit" || reason === "trick_winner" || reason === "meld_count" ||
      reason === "contract_target" || reason === "bid_selection" || reason === "pass_selection"
    ) {
      return reason;
    }

    if (outcome === "illegal") {
      return "off_suit";
    }

    if (outcome === "penalty") {
      return "captured_penalty";
    }

    return outcome === "risky" ? "won_clean_trick" : "followed_suit";
  }


  function savePlayBarbuHistory(nextHistory: PlayBarbuAttempt[]) {
    playBarbuHistory = nextHistory.slice(0, maxStoredPlayBarbuAttempts);

    try {
      if (typeof localStorage !== "undefined") localStorage.setItem(playBarbuHistoryStorageKey, JSON.stringify(playBarbuHistory));
    } catch { /* Review history remains available for this session. */ }
  }


  function loadPracticeSeed() {
    let storedSeed = 0;
    try {
      if (typeof localStorage !== "undefined") storedSeed = Number(localStorage.getItem(practiceSeedStorageKey));
    }
    catch { /* Use a fresh seed when local storage is unavailable. */ }

    if (Number.isInteger(storedSeed) && storedSeed > 0) {
      return storedSeed;
    }

    const dateSeed = Math.floor(Date.now() / 1000) % 1_000_000;
    return Math.max(1, dateSeed);
  }


  function usePracticeSeed() {
    const seed = practiceSeed;
    practiceSeed += 1;

    try {
      if (typeof localStorage !== "undefined") localStorage.setItem(practiceSeedStorageKey, String(practiceSeed));
    } catch { /* The in-memory seed still advances without persistence. */ }

    return seed;
  }


  function openCatalog() {
    appView = "catalog";
  }

  function openPremium() {
    appView = "premium";
  }


  async function openPrivacyPolicy(event: MouseEvent) {
    if (!isTauri()) return;
    event.preventDefault();
    if (openingPrivacyPolicy) return;

    openingPrivacyPolicy = true;
    privacyPolicyError = "";
    try {
      await invoke("open_privacy_policy");
    } catch {
      privacyPolicyError = "Could not open your browser. Please try again.";
    } finally {
      openingPrivacyPolicy = false;
    }
  }


  function openBarbuTable() {
    activeGameTable = "barbu";
    barbuFeature.openTable();
    barbuEntry = undefined;
    appView = "barbuFeature";
  }


  function openHeartsTable() {
    activeGameTable = "hearts";
    heartsEntry = undefined;
    heartsFeature.openTable();
    appView = "heartsFeature";
  }


  function openWhistTable() {
    activeGameTable = "whist";
    whistFeature.openTable();
    appView = "whistFeature";
  }


  function openSpadesTable() {
    activeGameTable = "spades";
    spadesFeature.openTable();
    appView = "spadesFeature";
  }


  function openBridgeTable() {
    activeGameTable = "bridge";
    bridgeFeature.openTable();
    appView = "bridgeFeature";
  }


  function openActiveGameTable() {
    if (activeGameTable === "belote") { openGame("belote"); return; }
    if (activeGameTable === "cribbage") { openGame("cribbage"); return; }
    if (activeGameTable === "euchre") { openGame("euchre"); return; }
    if (activeGameTable === "canasta") { openGame("canasta"); return; }
    if (activeGameTable === "gin-rummy") { openGame("gin-rummy"); return; }
    if (activeGameTable === "hearts") {
      openHeartsTable();
      return;
    }

    if (activeGameTable === "whist") {
      openWhistTable();
      return;
    }

    if (activeGameTable === "spades") {
      openSpadesTable();
      return;
    }

    if (activeGameTable === "bridge") {
      openBridgeTable();
      return;
    }

    openBarbuTable();
  }


  function openReference(referenceId = "barbu") {
    const reference = referenceCatalog.find((item) => item.id === referenceId);

    if (!reference) {
      return;
    }

    activeReferenceId = reference.id;
    appView = "reference";
  }


  function openGame(gameId: CatalogGameId) {
    if (!isCatalogGameAvailable(gameId, accessContext)) {
      if ($premium.available && catalogCategories.some(category => category.entries.some(entry => entry.id === gameId))) openPremium();
      return;
    }
    if (gameId === "belote") {
      activeGameTable = "belote";
      beloteFeature.openTable();
      appView = "beloteFeature";
      return;
    }
    if (gameId === "cribbage") {
      activeGameTable = "cribbage";
      cribbageFeature.openTable();
      appView = "cribbageFeature";
      return;
    }
    if (gameId === "euchre") {
      activeGameTable = "euchre";
      euchreFeature.openTable();
      appView = "euchreFeature";
      return;
    }
    if (gameId === "canasta") {
      activeGameTable = "canasta";
      canastaFeature.openTable();
      appView = "canastaFeature";
      return;
    }
    if (gameId === "gin-rummy") {
      activeGameTable = "gin-rummy";
      ginFeature.openTable();
      appView = "ginFeature";
      return;
    }
    if (gameId === "hearts") {
      openHeartsTable();
      return;
    }

    if (gameId === "whist") {
      openWhistTable();
      return;
    }

    if (gameId === "spades") {
      openSpadesTable();
      return;
    }

    if (gameId === "bridge") {
      openBridgeTable();
      return;
    }

    if (gameId === "card-counting") {
      appView = "cardCountingFeature";
      return;
    }

    if (gameId !== "barbu") {
      return;
    }

    barbuFeature.openTable("play");
    openBarbuTable();
  }


  function continueBarbuLearning() {
    openBarbuTable();
    barbuFeature.openTable("learn");
    barbuEntry = { kind: "continue" };
  }

  function continueGame(id: SavedGameId) {
    if (!isCatalogGameAvailable(id, accessContext)) { openGame(id); return; }
    openGame(id);
    playFeatures[id].resume();
  }

  function tryHearts() {
    openHeartsTable();
    heartsFeature.openTable("learn");
    if (!heartsIntroductionComplete) {
      heartsEntry = { kind: "introduction", action: heartsIntroduction.action, title: heartsIntroduction.title };
    }
  }


  function factsForSection(section: GameReference["sections"][number]) {
    return section.facts ?? [];
  }

</script>

<main class:fixed-play-screen={!gameAccessBlocked && ((appView === "whistFeature" && whistFixedSurface) || (appView === "heartsFeature" && heartsFixedSurface) || (appView === "spadesFeature" && spadesFixedSurface) || (appView === "bridgeFeature" && bridgeFixedSurface) || (appView === "barbuFeature" && barbuFixedSurface) || (appView === "cardCountingFeature" && cardCountingFixedSurface) || (appView === "ginFeature" && ginFixedSurface) || (appView === "canastaFeature" && canastaFixedSurface) || (appView === "euchreFeature" && euchreFixedSurface) || (appView === "cribbageFeature" && cribbageFixedSurface) || (appView === "beloteFeature" && beloteFixedSurface))} class="app-shell">
  {#if appView === "catalog"}
    <GameCatalog categories={catalogCategories} {savedGames} introduction={heartsIntroductionComplete ? heartsIntroduction.completed : heartsIntroduction} onOpen={openGame} onContinue={continueGame} onIntroduction={tryHearts} />

    <footer class="catalog-footer">
      {#if $premium.available}
        <button class="catalog-premium" type="button" onclick={openPremium}>{$premium.active ? "Manage Premium" : "Premium"}</button>
      {/if}
      <a href={privacyPolicyUrl} rel="noopener noreferrer" target="_blank" onclick={openPrivacyPolicy} aria-busy={openingPrivacyPolicy}>Privacy policy</a>
      {#if privacyPolicyError}
        <p role="alert">
          {privacyPolicyError}
          <span class="privacy-policy-url">{privacyPolicyUrl}</span>
        </p>
      {/if}
    </footer>
  {:else if appView === "premium" || gameAccessBlocked}
    <PremiumScreen feature={premium} onBack={openCatalog} />
  {:else if appView === "barbuFeature"}
    <BarbuGame feature={barbuFeature} initialEntry={barbuEntry} completedSteps={completedPathSteps} history={playBarbuHistory} nextSeed={usePracticeSeed}
      onBack={openCatalog} onReference={() => openReference("barbu")}
      {learningEvidence} onCompleteStep={completeCourseStep} onResetSteps={resetCourseSteps} onReviewComplete={completeLearningReview}
      onExerciseComplete={results => savePlayBarbuHistory([{ id: `${Date.now()}-${results.length}`, completedAt: new Date().toISOString(), results }, ...playBarbuHistory])}
      onSurfaceChange={fixed => { barbuFixedSurface = fixed; }} />
  {:else if appView === "bridgeFeature"}
    <BridgeGame feature={bridgeFeature} completedSteps={completedPathSteps} history={playBarbuHistory} nextSeed={usePracticeSeed}
      onBack={openCatalog} onReference={() => openReference("bridge")}
      {learningEvidence} onCompleteStep={completeCourseStep} onResetSteps={resetCourseSteps} onReviewComplete={completeLearningReview}
      onExerciseComplete={results => savePlayBarbuHistory([{ id: `${Date.now()}-${results.length}`, completedAt: new Date().toISOString(), results }, ...playBarbuHistory])}
      onSurfaceChange={fixed => { bridgeFixedSurface = fixed; }} />
  {:else if appView === "spadesFeature"}
    <SpadesGame feature={spadesFeature} completedSteps={completedPathSteps} history={playBarbuHistory} nextSeed={usePracticeSeed}
      onBack={openCatalog} onReference={() => openReference("spades")}
      {learningEvidence} onCompleteStep={completeCourseStep} onResetSteps={resetCourseSteps} onReviewComplete={completeLearningReview}
      onExerciseComplete={results => savePlayBarbuHistory([{ id: `${Date.now()}-${results.length}`, completedAt: new Date().toISOString(), results }, ...playBarbuHistory])}
      onSurfaceChange={fixed => { spadesFixedSurface = fixed; }} />
  {:else if appView === "heartsFeature"}
    <HeartsGame feature={heartsFeature} initialEntry={heartsEntry} onEntryConsumed={() => { heartsEntry = undefined; }} completedSteps={completedPathSteps} history={playBarbuHistory} nextSeed={usePracticeSeed}
      onExploreBarbu={() => { openBarbuTable(); barbuFeature.openTable("learn"); }}
      onBack={openCatalog} onReference={() => openReference("hearts")}
      {learningEvidence} onCompleteStep={completeCourseStep} onResetSteps={resetCourseSteps} onReviewComplete={completeLearningReview}
      onExerciseComplete={results => savePlayBarbuHistory([{ id: `${Date.now()}-${results.length}`, completedAt: new Date().toISOString(), results }, ...playBarbuHistory])}
      onSurfaceChange={fixed => { heartsFixedSurface = fixed; }} />
  {:else if appView === "whistFeature"}
    <WhistGame feature={whistFeature} completedSteps={completedPathSteps} history={playBarbuHistory} nextSeed={usePracticeSeed}
      onBack={openCatalog} onReference={() => openReference("whist")}
      {learningEvidence} onCompleteStep={completeCourseStep} onResetSteps={resetCourseSteps} onReviewComplete={completeLearningReview}
      onExerciseComplete={results => savePlayBarbuHistory([{ id: `${Date.now()}-${results.length}`, completedAt: new Date().toISOString(), results }, ...playBarbuHistory])}
      onSurfaceChange={fixed => { whistFixedSurface = fixed; }} />
  {:else if appView === "ginFeature"}
    <GinRummyGame feature={ginFeature} completedSteps={completedPathSteps} history={playBarbuHistory} nextSeed={usePracticeSeed}
      onBack={openCatalog} onReference={() => openReference("gin-rummy")}
      {learningEvidence} onCompleteStep={completeCourseStep} onResetSteps={resetCourseSteps} onReviewComplete={completeLearningReview}
      onExerciseComplete={results => savePlayBarbuHistory([{ id: `${Date.now()}-${results.length}`, completedAt: new Date().toISOString(), results }, ...playBarbuHistory])}
      onSurfaceChange={fixed => { ginFixedSurface = fixed; }} />
  {:else if appView === "beloteFeature"}
    <BeloteGame feature={beloteFeature} completedSteps={completedPathSteps} history={playBarbuHistory} nextSeed={usePracticeSeed}
      onBack={openCatalog} onReference={() => openReference("belote")}
      onCompleteStep={completeCourseStep} onResetSteps={resetCourseSteps} onReviewComplete={completeLearningReview}
      {learningEvidence}
      onExerciseComplete={results => savePlayBarbuHistory([{ id: `${Date.now()}-${results.length}`, completedAt: new Date().toISOString(), results }, ...playBarbuHistory])}
      onSurfaceChange={fixed => { beloteFixedSurface = fixed; }} />
  {:else if appView === "cribbageFeature"}
    <CribbageGame feature={cribbageFeature} completedSteps={completedPathSteps} history={playBarbuHistory} nextSeed={usePracticeSeed}
      onBack={openCatalog} onReference={() => openReference("cribbage")}
      {learningEvidence} onCompleteStep={completeCourseStep} onResetSteps={resetCourseSteps} onReviewComplete={completeLearningReview}
      onExerciseComplete={results => savePlayBarbuHistory([{ id: `${Date.now()}-${results.length}`, completedAt: new Date().toISOString(), results }, ...playBarbuHistory])}
      onSurfaceChange={fixed => { cribbageFixedSurface = fixed; }} />
  {:else if appView === "euchreFeature"}
    <EuchreGame feature={euchreFeature} completedSteps={completedPathSteps} history={playBarbuHistory} nextSeed={usePracticeSeed}
      onBack={openCatalog} onReference={() => openReference("euchre")}
      {learningEvidence} onCompleteStep={completeCourseStep} onResetSteps={resetCourseSteps} onReviewComplete={completeLearningReview}
      onExerciseComplete={results => savePlayBarbuHistory([{ id: `${Date.now()}-${results.length}`, completedAt: new Date().toISOString(), results }, ...playBarbuHistory])}
      onSurfaceChange={fixed => { euchreFixedSurface = fixed; }} />
  {:else if appView === "canastaFeature"}
    <CanastaGame feature={canastaFeature} completedSteps={completedPathSteps} history={playBarbuHistory} nextSeed={usePracticeSeed}
      onBack={openCatalog} onReference={() => openReference("canasta")}
      {learningEvidence} onCompleteStep={completeCourseStep} onResetSteps={resetCourseSteps} onReviewComplete={completeLearningReview}
      onExerciseComplete={results => savePlayBarbuHistory([{ id: `${Date.now()}-${results.length}`, completedAt: new Date().toISOString(), results }, ...playBarbuHistory])}
      onSurfaceChange={fixed => { canastaFixedSurface = fixed; }} />
  {:else if appView === "cardCountingFeature"}
    <CardCountingGame completedSteps={completedPathSteps} history={playBarbuHistory} nextSeed={usePracticeSeed}
      onBack={openCatalog} onReference={() => {}}
      {learningEvidence} onCompleteStep={completeCourseStep} onResetSteps={resetCourseSteps}
      onExerciseComplete={results => savePlayBarbuHistory([{ id: `${Date.now()}-${results.length}`, completedAt: new Date().toISOString(), results }, ...playBarbuHistory])}
      onSurfaceChange={fixed => { cardCountingFixedSurface = fixed; }} />
  {:else if appView === "reference"}
    <header class="topbar" aria-label={`${activeReference.title} rules`}>
      <button class="back-button" onclick={openActiveGameTable} type="button">Table</button>
      <div>
        <p class="eyebrow">{activeReference.family} family</p>
        <h1>{activeReference.title} rules</h1>
      </div>
      <div class="contract-status">
        <span>Baseline</span>
        <strong>{activeReference.baselineLabel ?? "Parlett"}</strong>
      </div>
    </header>

    <section class="reference-screen" aria-label="Game rules">
      <section class="reference-overview" aria-label={`${activeReference.title} overview`}>
        <p class="eyebrow">Rules source</p>
        <h2>{activeReference.baseline}</h2>
        <p>{formatCardText(activeReference.overview)}</p>
      </section>

      <section class="reference-sections" aria-label={`${activeReference.title} rules sections`}>
        {#each activeReference.sections as section}
          <article class="reference-card">
            <p class="eyebrow">{section.title}</p>
            <p>{formatCardText(section.body)}</p>
            {#if factsForSection(section).length}
              <dl>
                {#each factsForSection(section) as fact}
                  <div>
                    <dt>{fact.label}</dt>
                    <dd>{formatCardText(fact.value)}</dd>
                  </div>
                {/each}
              </dl>
            {/if}
          </article>
        {/each}
      </section>

      {#if activeReference.contracts.length}
      <section class="reference-list" aria-label="Contract rules">
        <div class="section-heading">
          <p class="eyebrow">Rules</p>
          <h2>{activeReferenceIsBarbu ? "Barbu contracts" : "Playing and scoring"}</h2>
        </div>
        <div class="reference-list-grid">
          {#each activeReference.contracts as contract}
            <article class="reference-card compact">
              <p class="eyebrow">{contract.title}</p>
              <h3>{formatCardText(contract.objective)}</h3>
              <p>{formatCardText(contract.scoring)}</p>
              <small>{formatCardText(contract.lesson)}</small>
            </article>
          {/each}
        </div>
      </section>

      {/if}
      <section class="reference-list" aria-label="Variants and varieties">
        <div class="section-heading">
          <p class="eyebrow">Varieties of play</p>
          <h2>Documented variations</h2>
        </div>
        <div class="reference-list-grid">
          {#each activeReference.variants as variant}
            <article class="reference-card compact">
              <p class="eyebrow">{variant.title}</p>
              <p>{formatCardText(variant.note)}</p>
            </article>
          {/each}
        </div>
      </section>

      <div class="course-actions">
        <button class="secondary-action" onclick={openActiveGameTable} type="button">Table</button>
        {#if activeReferenceIsBarbu}
          <button class="primary-action" onclick={continueBarbuLearning} type="button">Continue path</button>
        {:else}
          <button class="primary-action" onclick={openActiveGameTable} type="button">Back to {activeReference.title} table</button>
        {/if}
      </div>
    </section>
  {/if}
</main>
