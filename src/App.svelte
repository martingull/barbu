<script lang="ts">
  import { onMount } from "svelte";
  import PremiumScreen from "./features/premium/PremiumScreen.svelte";
  import { createPremiumFeature } from "./features/premium/premiumFeature";
  import { nativeBilling } from "./features/premium/nativeBilling";
  import { createGameRoutes } from "./features/gameRoutes";
  import { registry } from "./games";
  import { gameCatalogTab, getCatalogCategories, getHomeTabs, isCatalogGameAvailable, isGamePreview } from "./games/catalog";
  import { normalizePlayBarbuHistory } from "./lessons/storedDrillHistory";
  import type { LearningEntry } from "./features/featureServices";
  import type { PlayBarbuAttempt } from "./lessons/drillReview";
  import { invoke, isTauri } from "@tauri-apps/api/core";
  import GameCatalog from "./features/catalog/GameCatalog.svelte";
  import HomeNavigation from "./features/catalog/HomeNavigation.svelte";
  import { continueGames } from "./features/catalog/catalogPresentation";
  import { heartsIntroduction } from "./games/hearts";
  import { referenceCatalog, type GameReference } from "./games/referenceCatalog";
  import { createLearningEvidenceStore } from "./persistence/learningEvidence";
  import { recordLearningAttempt } from "./domain/learningEvidence";
  import { recordLearningReview, type ReviewResult } from "./domain/learningReview";
  import type { DrillResult } from "./lessons/drillDecision";
  import { formatCardText } from "./presentation/cardDisplay";
  import SettingsScreen from "./features/settings/SettingsScreen.svelte";
  import { createAppSettings } from "./features/settings/appSettings";

  type AppView = "catalog" | "premium" | "game" | "reference" | "settings";
  const premium = createPremiumFeature(nativeBilling);
  onMount(() => {
    void premium.initialize();
    const params = new URL(location.href).searchParams;
    const preview = params.get("preview");
    const previewRoute = preview ? routes.get(preview) : undefined;
    if (preview && previewRoute?.previewPlay && isGamePreview(preview)) {
      const seed = Number(params.get("seed"));
      if (params.has("seed") && Number.isSafeInteger(seed) && seed >= 0) practiceSeed = seed;
      openGame(preview);
      if (params.get("tab") !== "learn") previewRoute.previewPlay();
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
  $: homeTabs = getHomeTabs(accessContext);
  const privacyPolicyUrl = "https://martingull.github.io/barbu/privacy-policy.html";
  let privacyPolicyError = "";
  let openingPrivacyPolicy = false;
  const progressStorageKey = "barbu.courseProgress.v1";
  const practiceSeedStorageKey = "barbu.practiceSeed.v1";
  const playBarbuHistoryStorageKey = "barbu.playHistory.v1";
  const maxStoredPlayBarbuAttempts = 8;

  let appView: AppView = "catalog";
  let settingsReturn: "catalog" | "game" = "catalog";
  let activeReferenceId = referenceCatalog[0].id;
  let practiceSeed = loadPracticeSeed();
  let completedPathSteps = loadCourseProgress();
  const evidenceStore = createLearningEvidenceStore(() => typeof localStorage === "undefined" ? undefined : localStorage);
  let learningEvidence = evidenceStore.load()?.skills ?? {};
  let playBarbuHistory = loadPlayBarbuHistory();
  let initialEntry: LearningEntry | undefined;
  let fixedSurface = false;
  const storage = () => typeof localStorage === "undefined" ? undefined : localStorage;
  const settings = createAppSettings(storage);
  const routes = createGameRoutes({ storage, nextSeed: usePracticeSeed }, settings);
  const { saves } = routes;
  let route: ReturnType<typeof routes.get>;
  let screen: ReturnType<NonNullable<typeof route>["load"]>;
  $: savedGames = continueGames($saves, accessContext);
  $: gameAccessBlocked = appView === "game" && !!route && !isCatalogGameAvailable(route.id, accessContext);
  $: homeActivityTab = appView === "game" && !fixedSurface && !gameAccessBlocked
    ? homeTabs.find(tab => tab.id === route?.id) : undefined;
  $: activeHomeTab = appView === "catalog" ? gameCatalogTab : homeActivityTab;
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

  function openHomeTab(id: string) {
    if (id === activeHomeTab?.id) return;
    if (id === gameCatalogTab.id) openCatalog();
    else if (homeTabs.some(tab => tab.id === id)) openGame(id);
  }

  function openSettings() {
    settingsReturn = homeActivityTab ? "game" : "catalog";
    appView = "settings";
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


  function openActiveGameTable() {
    if (route) openGame(route.id);
  }

  function openReference() {
    const referenceId = route && registry.get(route.id)?.table.referenceId;
    const reference = referenceCatalog.find((item) => item.id === referenceId);

    if (!reference) {
      return;
    }

    activeReferenceId = reference.id;
    appView = "reference";
  }


  function openGame(gameId: string, tab?: "learn" | "play", entry?: LearningEntry) {
    if (!isCatalogGameAvailable(gameId, accessContext)) {
      if ($premium.available && catalogCategories.some(category => category.entries.some(item => item.id === gameId))) openPremium();
      return;
    }
    const next = routes.get(gameId);
    if (!next) return;
    initialEntry = entry;
    fixedSurface = false;
    next.open(tab);
    route = next;
    screen = next.load();
    appView = "game";
    return next;
  }

  function continueGame(id: string) {
    openGame(id)?.resume?.();
  }

  function tryHearts() {
    openGame("hearts", "learn", heartsIntroductionComplete ? undefined
      : { kind: "introduction", action: heartsIntroduction.action, title: heartsIntroduction.title });
  }

  function recordExercise(results: DrillResult[]) {
    savePlayBarbuHistory([{ id: `${Date.now()}-${results.length}`, completedAt: new Date().toISOString(), results }, ...playBarbuHistory]);
  }

  function factsForSection(section: GameReference["sections"][number]) {
    return section.facts ?? [];
  }

</script>

{#snippet homeFooter()}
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
{/snippet}

<main class:fixed-play-screen={!gameAccessBlocked && appView === "game" && fixedSurface} class="app-shell">
  {#if activeHomeTab}
    <HomeNavigation tabs={homeTabs} active={activeHomeTab.id} onSelect={openHomeTab} onSettings={openSettings} />
    {#each homeTabs as tab (tab.id)}
      {#if tab.id !== activeHomeTab.id}
        <div id={`home-panel-${tab.id}`} role="tabpanel" aria-labelledby={`home-tab-${tab.id}`} hidden></div>
      {/if}
    {/each}
  {/if}

  {#if appView === "catalog"}
    <div id={`home-panel-${gameCatalogTab.id}`} role="tabpanel" aria-labelledby={`home-tab-${gameCatalogTab.id}`}>
      <GameCatalog categories={catalogCategories} {savedGames} introduction={heartsIntroductionComplete ? heartsIntroduction.completed : heartsIntroduction}
        onOpen={id => openGame(id, registry.get(id)?.catalog.entryTab)} onContinue={continueGame} onIntroduction={tryHearts} />
      {@render homeFooter()}
    </div>
  {:else if appView === "settings"}
    <SettingsScreen {settings} backLabel={settingsReturn === "game" ? "Back" : "Games"} onBack={() => { appView = settingsReturn; }} />
  {:else if appView === "premium" || gameAccessBlocked}
    <PremiumScreen feature={premium} onBack={openCatalog} />
  {:else if appView === "game" && route}
    <div class:screen-content={!homeActivityTab} id={homeActivityTab && `home-panel-${homeActivityTab.id}`}
      role={homeActivityTab ? "tabpanel" : undefined} aria-labelledby={homeActivityTab && `home-tab-${homeActivityTab.id}`}>
      {#await screen}
        <p role="status">Opening table...</p>
      {:then module}
        <svelte:component this={module.default} {...route.props} {initialEntry} onEntryConsumed={() => { initialEntry = undefined; }}
          onExploreBarbu={() => openGame("barbu", "learn")} completedSteps={completedPathSteps} history={playBarbuHistory}
          nextSeed={usePracticeSeed} onBack={openCatalog} onReference={openReference}
          {learningEvidence} onCompleteStep={completeCourseStep} onResetSteps={resetCourseSteps} onReviewComplete={completeLearningReview}
          onExerciseComplete={recordExercise} onSurfaceChange={(fixed: boolean) => { fixedSurface = fixed; }} />
      {:catch}
        <p role="alert">Could not open this table.</p>
        <button class="secondary-action" onclick={openCatalog} type="button">Back to games</button>
      {/await}
      {#if homeActivityTab}{@render homeFooter()}{/if}
    </div>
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
          <button class="primary-action" onclick={() => openGame("barbu", "learn", { kind: "continue" })} type="button">Continue path</button>
        {:else}
          <button class="primary-action" onclick={openActiveGameTable} type="button">Back to {activeReference.title} table</button>
        {/if}
      </div>
    </section>
  {/if}
</main>

<style>
  .screen-content { display: contents; }
</style>
