import { ANALYTICS_CONFIG, MAX_NOTE_LEN } from "./config.js";
import { initAnalytics, trackEvent } from "./analytics.js";
import { categories, categoryOf } from "./data/categories.js";
import { getTest, registry } from "./data/registry.js";
import { getSeoForRoute } from "./data/seo.js";
import { EXPERIMENT_CHECKS, isWorkshopReady } from "./data/workshop-shared.js";
import { createRouter } from "./router.js";
import {
  answeredCount,
  emptyState,
  exportState,
  getTestInput,
  isComplete,
  isQuestionKind,
  loadState,
  probeStorage,
  sanitizeTestAnswers,
  saveState,
  totalSteps,
  tournamentProgress,
  validateState,
} from "./state.js";
import { $, clamp, sumArr, trimStr, uid } from "./utils.js";
import { confirmDialog, renderShell, showToast } from "./ui/shell.js";
import { renderCategory, renderHome, mountHeroNews, setHeroNews, stopHeroNews } from "./ui/home.js";
import {
  closeSearch,
  isSearchOpen,
  moveSearchActive,
  openSearch,
  pickSearchActive,
  updateSearchResults,
} from "./ui/search.js";
import { renderTestView } from "./ui/test-views.js";
import { renderWorkshopView, updateWorkshopPreview } from "./ui/workshop-views.js";
import { renderResultView } from "./ui/result-views.js";
import { renderHistory } from "./ui/history.js";
import { renderSettings } from "./ui/settings.js";
import { renderProfile } from "./ui/profile.js";
import { renderCompare } from "./ui/compare.js";
import { renderTeam } from "./ui/team.js";
import { renderAbout } from "./ui/about.js";
import { renderUpdates } from "./ui/updates.js";
import { countUnreadUpdates, updates } from "./data/updates.js";
import {
  getAllSpotlightIds,
  mountSpotlight,
  stopSpotlight,
} from "./core/onboarding.js";
import {
  buildAiPrompt,
  buildInterviewQuestions,
  formatUserManualMarkdown,
  generateCareerSprintIcs,
  getLeadText,
  inferNavigatorSliders,
  latestByTest,
  suggestSkillsFromState,
} from "./core/profile-engine.js";

const appEl = $("#app");
const loadedTests = new Map();
let shareModule = null;

let state = loadState();
let storageOk = probeStorage();
let route = { name: "home" };
let uiState = {
  q: 0,
  showGrid: false,
  showTable: false,
  showIntro: false,
  activeTrack: "quick",
  matrixMode: "matrix",
  navSliders: {
    peopleSystems: 50,
    creativeStruct: 50,
    stabilityRisk: 50,
    depthBreadth: 50,
  },
  historyDiff: null,
  compareName: "",
  compareToken: "",
  teamMembers: [],
};

let saveTimer = null;
let autoAdvanceTimer = null;
let renderSeq = 0;

function cancelAutoAdvance() {
  clearTimeout(autoAdvanceTimer);
  autoAdvanceTimer = null;
}

function persistNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  try {
    saveState(state);
  } catch (err) {
    if (storageOk) {
      storageOk = false;
      renderCurrent();
    }
    console.warn("Не удалось сохранить данные", err);
  }
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persistNow, 300);
}

window.addEventListener("pagehide", () => {
  if (saveTimer) persistNow();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && saveTimer) persistNow();
});

// Тема оформления
const darkQuery = window.matchMedia
  ? window.matchMedia("(prefers-color-scheme: dark)")
  : null;

function resolvedTheme() {
  if (state.theme === "system") {
    return darkQuery && darkQuery.matches ? "dark" : "light";
  }
  return state.theme;
}

function applyTheme() {
  const theme = resolvedTheme();
  document.documentElement.dataset.theme = theme;
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = theme === "dark" ? "#09090b" : "#ffffff";
}

if (darkQuery && darkQuery.addEventListener) {
  darkQuery.addEventListener("change", () => {
    if (state.theme === "system") {
      applyTheme();
      renderCurrent();
    }
  });
}

// Ленивая загрузка модулей методик
async function loadTestModule(id) {
  if (loadedTests.has(id)) return loadedTests.get(id);
  const entry = getTest(id);
  if (!entry) return null;
  const mod = await entry.loader();
  const test = mod.default;
  if (test) loadedTests.set(id, test);
  return test;
}

function latestResult(testId) {
  return state.results.find((item) => item.testId === testId) || null;
}

function computeLeadSummary(test, answers) {
  try {
    const computed = test.compute(answers);
    const lead = computed.lead || {};
    return {
      name: String(lead.name || ""),
      value: lead.value ?? null,
      level: String(lead.level || ""),
    };
  } catch {
    return { name: "", value: null, level: "" };
  }
}

function getLeadSummaryFor(meta, record) {
  if (record.leadSummary && record.leadSummary.name) {
    return record.leadSummary;
  }
  const cached = loadedTests.get(meta.id);
  if (cached) {
    const summary = computeLeadSummary(cached, record.answers);
    if (summary.name) {
      record.leadSummary = summary;
      scheduleSave();
    }
    return summary;
  }
  return { name: "", value: null, level: "" };
}

function getLeadNameFor(meta, record) {
  return getLeadSummaryFor(meta, record).name;
}

// Дозагрузка leadSummary только для устаревших записей (из proforient.v2), где его нет
async function backfillMissingSummaries() {
  const missingIds = [
    ...new Set(
      state.results
        .filter((r) => !(r.leadSummary && r.leadSummary.name) && getTest(r.testId))
        .map((r) => r.testId),
    ),
  ];
  if (!missingIds.length) return;
  let updated = false;
  await Promise.all(
    missingIds.map(async (id) => {
      try {
        const test = await loadTestModule(id);
        if (!test) return;
        state.results.forEach((r) => {
          if (r.testId === id && !(r.leadSummary && r.leadSummary.name)) {
            const summary = computeLeadSummary(test, r.answers);
            if (summary.name) {
              r.leadSummary = summary;
              updated = true;
            }
          }
        });
      } catch {}
    }),
  );
  if (updated) {
    persistNow();
    if (route.name === "home" || route.name === "history") {
      renderCurrent();
    }
  }
}

function saveResultRecord(test) {
  const cleanAnswers = sanitizeTestAnswers(test, getTestInput(state, test));
  const latest = latestResult(test.id);
  if (latest && JSON.stringify(latest.answers) === JSON.stringify(cleanAnswers)) {
    if (!(latest.leadSummary && latest.leadSummary.name)) {
      latest.leadSummary = computeLeadSummary(test, cleanAnswers);
      persistNow();
    }
    return latest;
  }
  const record = {
    id: uid(),
    testId: test.id,
    date: new Date().toISOString(),
    answers: JSON.parse(JSON.stringify(cleanAnswers)),
    leadSummary: computeLeadSummary(test, cleanAnswers),
  };
  state.results.unshift(record);
  persistNow();
  const cat = categoryOf(test.id);
  trackEvent("test_complete", {
    test_id: test.id,
    category_id: cat ? cat.id : "",
  });
  return record;
}

function answersMatchRecord(test, record) {
  const current = sanitizeTestAnswers(test, getTestInput(state, test));
  return JSON.stringify(current) === JSON.stringify(record.answers);
}

function clearTestProgress(meta) {
  delete state.answers[meta.id];
  if (meta.kind === "reflection") delete state.notes[meta.id];
  state.pos[meta.id] = 0;
  persistNow();
}

function firstMissingQuestion(test) {
  const answers = state.answers[test.id] || {};
  for (let i = 0; i < test.questions.length; i++) {
    if (answers[i] === undefined || answers[i] === null) return i;
  }
  return -1;
}

function setQuestionIndex(test, index) {
  uiState.q = clamp(index, 0, test.questions.length - 1);
  state.pos[test.id] = uiState.q;
  persistNow();
}

function setBelbinSection(test, index) {
  uiState.q = clamp(index, 0, test.sections.length - 1);
  state.pos[test.id] = uiState.q;
  persistNow();
}

function applySeoMeta(r) {
  const seo = getSeoForRoute(r, { categories, getTest });
  document.title = seo.title;
  const setMeta = (selector, attr, value) => {
    const el = $(selector);
    if (el) el.setAttribute(attr, value);
  };
  setMeta('meta[name="description"]', "content", seo.description);
  setMeta('meta[name="robots"]', "content", seo.robots);
  setMeta('link[rel="canonical"]', "href", seo.canonical);
  setMeta('meta[property="og:title"]', "content", seo.title);
  setMeta('meta[property="og:description"]', "content", seo.description);
  setMeta('meta[property="og:url"]', "content", seo.canonical);
  setMeta('meta[name="twitter:title"]', "content", seo.title);
  setMeta('meta[name="twitter:description"]', "content", seo.description);
}

function markFeatureSeen(featureId) {
  if (!featureId) return;
  if (!Array.isArray(state.seenFeatures)) state.seenFeatures = [];
  if (!state.seenFeatures.includes(featureId)) {
    state.seenFeatures.push(featureId);
    persistNow();
  }
}

function markUpdateRead(updateId) {
  if (!updateId) return;
  if (!Array.isArray(state.seenUpdates)) state.seenUpdates = [];
  if (!state.seenUpdates.includes(updateId)) {
    state.seenUpdates.push(updateId);
    persistNow();
  }
}

function mountHtml(content, opts = {}) {
  applyTheme();
  applySeoMeta(route);
  appEl.classList.toggle("enter", Boolean(opts.enter));
  appEl.innerHTML = renderShell(content, {
    route,
    resultsCount: state.results.length,
    storageOk,
    theme: resolvedTheme(),
    unreadUpdatesCount: countUnreadUpdates(state.seenUpdates),
  });
  stopHeroNews();
  mountHeroNews();
  stopSpotlight();
  mountSpotlight(route, state, {
    onSeen: (featureId) => markFeatureSeen(featureId),
    onDismissAll: () => {
      state.seenFeatures = [
        ...new Set([...(state.seenFeatures || []), ...getAllSpotlightIds()]),
      ];
      persistNow();
      showToast("Подсказки скрыты — вернуть их можно в Настройках");
    },
    onOpenUpdate: (updateId) => {
      router.navigate({ name: "updates", id: updateId || "" });
    },
  });
  if (opts.focus) {
    const node = $(opts.focus);
    if (node) {
      node.focus({ preventScroll: true });
      return;
    }
  }
  if (opts.focusMain) {
    const main = $("#main");
    if (main) main.focus({ preventScroll: true });
  }
}

function renderCurrent(opts = {}) {
  if (route.name === "home") {
    mountHtml(renderHome(state, getLeadNameFor, uiState.activeTrack), opts);
    return;
  }
  if (route.name === "profile") {
    mountHtml(renderProfile(state, getLeadNameFor), opts);
    return;
  }
  if (route.name === "compare") {
    mountHtml(renderCompare(state, uiState), opts);
    return;
  }
  if (route.name === "team") {
    mountHtml(renderTeam(uiState.teamMembers), opts);
    return;
  }
  if (route.name === "about") {
    mountHtml(renderAbout(), opts);
    return;
  }
  if (route.name === "updates") {
    mountHtml(renderUpdates(state, route.id || null), opts);
    return;
  }
  if (route.name === "category") {
    const cat = categories.find((c) => c.id === (route.cat || route.id));
    if (!cat) {
      route = { name: "home" };
      mountHtml(renderHome(state, getLeadNameFor, uiState.activeTrack), opts);
      return;
    }
    mountHtml(renderCategory(cat, state), opts);
    return;
  }
  if (route.name === "history") {
    mountHtml(renderHistory(state.results, getLeadSummaryFor, uiState.historyDiff), opts);
    return;
  }
  if (route.name === "settings") {
    mountHtml(renderSettings(state), opts);
    return;
  }
  if (route.name === "test") {
    const test = loadedTests.get(route.id);
    if (!test) return;
    const html =
      test.kind === "workshop"
        ? renderWorkshopView(test, state)
        : renderTestView(test, state, uiState);
    mountHtml(html, opts);
    return;
  }
  if (route.name === "result") {
    const test = loadedTests.get(route.id);
    const record = state.results.find(
      (r) => r.id === route.rid && r.testId === route.id,
    );
    if (!test || !record) return;
    try {
      const computed = test.compute(record.answers);
      mountHtml(renderResultView(test, record, computed), opts);
    } catch (err) {
      console.error(err);
      mountHtml(
        '<div class="card card-secondary"><div class="empty"><p role="alert">Не удалось отобразить результат — возможно, данные повреждены.</p><button class="btn btn-primary" data-action="history">К результатам</button></div></div>',
        opts,
      );
    }
  }
}

async function handleRoute(incoming) {
  cancelAutoAdvance();
  closeSearch();
  const seq = ++renderSeq;

  if (incoming.name === "not-found") {
    route = { name: "home" };
  } else {
    route = { ...incoming };
  }

  if (route.name === "category") {
    const cat = categories.find((c) => c.id === (route.cat || route.id));
    if (!cat) {
      route = { name: "home" };
    } else {
      route.cat = cat.id;
      trackEvent("category_open", { category_id: cat.id });
    }
  }

  if (route.name === "test") {
    const meta = getTest(route.id);
    if (!meta) {
      route = { name: "home" };
    } else {
      let test = loadedTests.get(meta.id);
      if (!test) {
        mountHtml('<div class="card card-secondary"><div class="empty">Загрузка методики…</div></div>');
        try {
          test = await loadTestModule(meta.id);
        } catch (err) {
          console.error(err);
          if (seq !== renderSeq) return;
          mountHtml(
            '<div class="card card-secondary"><div class="empty"><p role="alert">Не удалось загрузить методику.</p><button class="btn btn-primary" data-action="home">На главную</button></div></div>',
          );
          return;
        }
        if (seq !== renderSeq) return;
      }
      if (isQuestionKind(test)) {
        uiState.q = clamp(state.pos[test.id] ?? 0, 0, test.questions.length - 1);
      } else if (test.kind === "points") {
        uiState.q = clamp(state.pos[test.id] ?? 0, 0, test.sections.length - 1);
      } else if (test.kind === "swipe") {
        uiState.q = clamp(state.pos[test.id] ?? 0, 0, (test.items?.length || 1) - 1);
      } else {
        uiState.q = 0;
      }
      uiState.showGrid = false;
      uiState.showTable = false;
      uiState.showIntro =
        test.kind !== "workshop" &&
        test.kind !== "matrix" &&
        answeredCount(test, getTestInput(state, test)) === 0;
    }
  }

  if (route.name === "compare" && route.token) {
    uiState.compareToken = route.token;
  }
  if (route.name === "updates" && route.id) {
    markUpdateRead(route.id);
  }
  if (route.name !== "history") {
    uiState.historyDiff = null;
  }

  if (route.name === "result") {
    const meta = getTest(route.id);
    const record =
      meta &&
      (state.results.find((r) => r.id === route.rid && r.testId === meta.id) ||
        latestResult(meta.id));
    if (!meta || !record) {
      route = { name: "home" };
    } else {
      route.rid = record.id;
      let test = loadedTests.get(meta.id);
      if (!test) {
        mountHtml('<div class="card card-secondary"><div class="empty">Загрузка результата…</div></div>');
        try {
          test = await loadTestModule(meta.id);
        } catch (err) {
          console.error(err);
          if (seq !== renderSeq) return;
          mountHtml(
            '<div class="card card-secondary"><div class="empty"><p role="alert">Не удалось загрузить результат.</p><button class="btn btn-primary" data-action="history">К результатам</button></div></div>',
          );
          return;
        }
        if (seq !== renderSeq) return;
      }
    }
  }

  renderCurrent({ enter: true, focusMain: true });
  window.scrollTo(0, 0);

  if (route.name === "home" || route.name === "history" || route.name === "profile" || route.name === "compare") {
    backfillMissingSummaries();
  }
}

const router = createRouter(handleRoute);

function answerQuestion(test, rawValue) {
  if (route.name !== "test" || route.id !== test.id || !isQuestionKind(test)) return;
  const current = state.answers[test.id];
  if (!current || Object.keys(current).length === 0) {
    const cat = categoryOf(test.id);
    trackEvent("test_start", { test_id: test.id, category_id: cat ? cat.id : "" });
  }
  cancelAutoAdvance();
  const qIndex = uiState.q;
  const val = test.kind === "choice" ? Number(rawValue) : rawValue;
  if (!state.answers[test.id]) state.answers[test.id] = {};
  state.answers[test.id][qIndex] = val;
  persistNow();
  renderCurrent({ focus: `[data-action="answer"][data-value="${rawValue}"]` });

  if (state.autoAdvance && qIndex < test.questions.length - 1) {
    const pickedBtn = $(`[data-action="answer"][data-value="${rawValue}"]`);
    if (pickedBtn) pickedBtn.classList.add("is-picked");
    autoAdvanceTimer = setTimeout(() => {
      if (route.name !== "test" || route.id !== test.id || uiState.q !== qIndex) return;
      setQuestionIndex(test, qIndex + 1);
      renderCurrent({ enter: true, focus: "#q-card" });
    }, 380);
  }
}

function answerSwipe(test, val) {
  if (route.name !== "test" || route.id !== test.id || test.kind !== "swipe") return;
  cancelAutoAdvance();
  const qIndex = uiState.q;
  if (!state.answers[test.id]) state.answers[test.id] = {};
  state.answers[test.id][qIndex] = val;
  persistNow();
  renderCurrent({ focus: `[data-action="swipe-answer"][data-value="${val}"]` });
  if (qIndex < test.items.length - 1) {
    autoAdvanceTimer = setTimeout(() => {
      if (route.name !== "test" || route.id !== test.id || uiState.q !== qIndex) return;
      uiState.q = clamp(qIndex + 1, 0, test.items.length - 1);
      state.pos[test.id] = uiState.q;
      persistNow();
      renderCurrent({ enter: true, focus: "#q-card" });
    }, 320);
  }
}

function gotoQuestion(test, index) {
  cancelAutoAdvance();
  setQuestionIndex(test, index);
  renderCurrent({ enter: true, focus: "#q-card" });
}

function adjustBelbin(test, itemIdx, delta) {
  if (route.name !== "test" || route.id !== test.id || test.kind !== "points") return;
  const existing = state.answers[test.id];
  if (!existing || Object.keys(existing).length === 0) {
    const cat = categoryOf(test.id);
    trackEvent("test_start", { test_id: test.id, category_id: cat ? cat.id : "" });
  }
  cancelAutoAdvance();
  const sIndex = uiState.q;
  const bucket = state.answers[test.id] || (state.answers[test.id] = {});
  const row =
    bucket[sIndex] && bucket[sIndex].length === 8
      ? bucket[sIndex].slice()
      : new Array(8).fill(0);
  if (row[itemIdx] + delta < 0 || sumArr(row) + delta > test.pointsPer) return;
  row[itemIdx] += delta;
  bucket[sIndex] = row;
  persistNow();
  renderCurrent({
    focus: `[data-action="${delta > 0 ? "bel-inc" : "bel-dec"}"][data-i="${itemIdx}"]`,
  });

  if (
    state.autoAdvance &&
    sumArr(row) === test.pointsPer &&
    sIndex < test.sections.length - 1
  ) {
    autoAdvanceTimer = setTimeout(() => {
      if (route.name !== "test" || route.id !== test.id || uiState.q !== sIndex) return;
      setBelbinSection(test, sIndex + 1);
      renderCurrent({ enter: true, focus: "#q-card" });
    }, 700);
  }
}

function pickMotive(test, idx) {
  if (!test || test.kind !== "tournament") return;
  const bucket = state.answers[test.id] || (state.answers[test.id] = { picks: [] });
  bucket.picks = bucket.picks || [];
  if (bucket.picks.length === 0) {
    const cat = categoryOf(test.id);
    trackEvent("test_start", { test_id: test.id, category_id: cat ? cat.id : "" });
  }
  const progress = tournamentProgress(bucket.picks, test.motives.length);
  if (progress.done || !progress.current.includes(idx)) return;
  bucket.picks.push(idx);
  persistNow();
  const next = tournamentProgress(bucket.picks, test.motives.length);
  renderCurrent({ enter: true, focus: next.done ? "#main" : "#q-card" });
}

function undoMotive(test) {
  const bucket = state.answers[test.id];
  if (!bucket || !Array.isArray(bucket.picks) || !bucket.picks.length) return;
  bucket.picks.pop();
  persistNow();
  renderCurrent({ enter: true, focus: "#q-card" });
}

function finishTest(test) {
  cancelAutoAdvance();
  if (!isComplete(test, state)) {
    if (test.kind === "points") {
      showToast("Распределите все 10 баллов в каждом блоке");
      return;
    }
    const missing = firstMissingQuestion(test);
    const left = totalSteps(test) - answeredCount(test, getTestInput(state, test));
    showToast(`Осталось ответить на ${left}`);
    if (missing >= 0) gotoQuestion(test, missing);
    return;
  }
  const record = saveResultRecord(test);
  router.navigate({ name: "result", id: test.id, rid: record.id });
}

async function resetTestProgress(test) {
  if (isComplete(test, state)) {
    saveResultRecord(test);
    clearTestProgress(test);
    showToast("Результат в истории, ответы сброшены");
  } else {
    if (
      answeredCount(test, getTestInput(state, test)) > 0 &&
      !(await confirmDialog("Сбросить ответы по этой методике?", "Сбросить", true))
    ) {
      return;
    }
    clearTestProgress(test);
  }
  if (route.name === "test") {
    uiState.q = 0;
    uiState.showGrid = false;
    renderCurrent({ enter: true, focusMain: true });
    window.scrollTo(0, 0);
  } else {
    router.navigate({ name: "test", id: test.id });
  }
}

async function ensureShareModule() {
  if (!shareModule) {
    shareModule = await import("./share.js");
  }
  return shareModule;
}

const actions = {
  home() {
    router.navigate({ name: "home" });
  },
  "open-profile"() {
    router.navigate({ name: "profile" });
  },
  "open-compare"() {
    router.navigate({ name: "compare", token: uiState.compareToken || "" });
  },
  "open-team"() {
    router.navigate({ name: "team" });
  },
  "open-about"() {
    router.navigate({ name: "about" });
  },
  "open-updates"() {
    router.navigate({ name: "updates", id: "" });
  },
  "open-update"(el) {
    const id = el.dataset.updateId || "";
    if (id) markUpdateRead(id);
    router.navigate({ name: "updates", id });
  },
  "mark-updates-read"() {
    state.seenUpdates = updates.map((u) => u.id);
    persistNow();
    renderCurrent();
    showToast("Все обновления отмечены прочитанными");
  },
  "reset-onboarding"() {
    state.seenFeatures = [];
    persistNow();
    router.navigate({ name: "home" });
    showToast("Подсказки по новинкам снова включены");
  },
  "select-track"(el) {
    uiState.activeTrack = el.dataset.track || "quick";
    renderCurrent();
  },
  "start-test"() {
    uiState.showIntro = false;
    renderCurrent({ enter: true, focus: "#q-card" });
  },
  "swipe-answer"(el, meta) {
    const test = meta && loadedTests.get(meta.id);
    if (test) answerSwipe(test, el.dataset.value);
  },
  "swipe-prev"(el, meta) {
    const test = meta && loadedTests.get(meta.id);
    if (!test || test.kind !== "swipe") return;
    cancelAutoAdvance();
    uiState.q = clamp(uiState.q - 1, 0, test.items.length - 1);
    state.pos[test.id] = uiState.q;
    persistNow();
    renderCurrent({ enter: true, focus: "#q-card" });
  },
  "swipe-next"(el, meta) {
    const test = meta && loadedTests.get(meta.id);
    if (!test || test.kind !== "swipe") return;
    cancelAutoAdvance();
    uiState.q = clamp(uiState.q + 1, 0, test.items.length - 1);
    state.pos[test.id] = uiState.q;
    persistNow();
    renderCurrent({ enter: true, focus: "#q-card" });
  },
  "matrix-mode"(el) {
    uiState.matrixMode = el.dataset.mode === "navigator" ? "navigator" : "matrix";
    renderCurrent();
  },
  "nav-prefill"() {
    const inferred = inferNavigatorSliders(state);
    if (!inferred.signals) {
      showToast("Пройдите хотя бы один тест (Холланд, Склонности или Мотивы)");
      return;
    }
    uiState.navSliders = {
      peopleSystems: inferred.peopleSystems,
      creativeStruct: inferred.creativeStruct,
      stabilityRisk: inferred.stabilityRisk,
      depthBreadth: inferred.depthBreadth,
    };
    renderCurrent();
    showToast("Слайдеры настроены по вашим результатам");
  },
  "ws-autofill"(el, meta) {
    if (!meta || meta.kind !== "workshop") return;
    const suggested = suggestSkillsFromState(state);
    if (!suggested.length) {
      showToast("Нет подсказок — пройдите сначала тесты интересов или Холланда");
      return;
    }
    const data = state.answers[meta.id] || (state.answers[meta.id] = {});
    if (meta.workshop === "hybrid") {
      data.skills = [...new Set([...(data.skills || []), ...suggested])].slice(0, 30);
    } else if (meta.workshop === "golden-zone") {
      data.likes = [...new Set([...(data.likes || []), ...suggested.slice(0, 4)])];
      data.strengths = [...new Set([...(data.strengths || []), ...suggested.slice(0, 4)])];
    } else if (meta.workshop === "t-shaped") {
      if (!(data.deepAreas && data.deepAreas.length)) {
        data.deepAreas = suggested.slice(0, 2);
        data.depthRatings = data.depthRatings || {};
        data.deepAreas.forEach((a) => { data.depthRatings[a] = data.depthRatings[a] || 3; });
      }
      data.breadth = [...new Set([...(data.breadth || []), ...suggested.slice(2, 6)])].filter(
        (x) => !(data.deepAreas || []).includes(x),
      );
    }
    data.done = false;
    persistNow();
    renderCurrent();
    showToast("Навыки из ваших тестов добавлены");
  },
  async "copy-ai-prompt"() {
    try {
      await navigator.clipboard.writeText(buildAiPrompt(state));
      showToast("Промпт для ИИ скопирован — вставьте в ChatGPT, Claude или Gemini");
    } catch {
      showToast("Не удалось скопировать промпт");
    }
  },
  async "copy-manual"() {
    try {
      await navigator.clipboard.writeText(formatUserManualMarkdown(state));
      showToast("«Инструкция ко мне» скопирована в Markdown");
    } catch {
      showToast("Не удалось скопировать текст");
    }
  },
  async "copy-interview"() {
    try {
      const text = buildInterviewQuestions(state)
        .map((item, i) => `${i + 1}. ${item.q} (${item.why})`)
        .join("\n");
      await navigator.clipboard.writeText(text);
      showToast("Вопросы для собеседования скопированы");
    } catch {
      showToast("Не удалось скопировать список");
    }
  },
  "print-dossier"() {
    window.print();
  },
  async "export-sprint-ics"(el, meta) {
    if (!meta || meta.workshop !== "experiment") return;
    const test = await loadTestModule(meta.id);
    if (!test) return;
    const record = el.dataset.rid
      ? state.results.find((r) => r.id === el.dataset.rid)
      : latestResult(meta.id);
    const answers = record ? record.answers : state.answers[meta.id] || {};
    const computed = test.compute(answers);
    const ics = generateCareerSprintIcs(computed);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    a.download = "career-sprint-7-days.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    showToast("Файл календаря (.ics) скачан");
  },
  async "compare-history"(el) {
    const testId = el.dataset.id;
    const rid = el.dataset.rid;
    const prevRid = el.dataset.prevRid;
    const currRec = state.results.find((r) => r.id === rid);
    const prevRec = state.results.find((r) => r.id === prevRid);
    if (!currRec || !prevRec) return;
    const test = await loadTestModule(testId);
    if (!test) return;
    const curr = test.compute(currRec.answers);
    const prev = test.compute(prevRec.answers);
    const prevMap = new Map((prev.scales || []).map((s) => [s.name, s.value]));
    const scales = (curr.scales || [])
      .filter((s) => typeof s.value === "number" && prevMap.has(s.name))
      .map((s) => {
        const pv = prevMap.get(s.name);
        return {
          name: s.name,
          prev: pv,
          curr: s.value,
          delta: Math.round((s.value - pv) * 10) / 10,
        };
      });
    uiState.historyDiff = {
      title: test.title,
      prevDate: prevRec.date,
      currDate: currRec.date,
      prevLead: prev.lead?.name || "",
      currLead: curr.lead?.name || "",
      scales,
    };
    renderCurrent();
    window.scrollTo({ top: 0, behavior: "smooth" });
  },
  "close-diff"() {
    uiState.historyDiff = null;
    renderCurrent();
  },
  async "copy-compare-link"() {
    const input = $("#compare-my-url");
    if (!input) return;
    try {
      await navigator.clipboard.writeText(input.value);
      showToast("Ссылка для сравнения скопирована");
    } catch {
      input.select();
      showToast("Выделите и скопируйте ссылку");
    }
  },
  "apply-compare-peer"() {
    const input = $("#compare-peer-input");
    if (!input) return;
    uiState.compareToken = input.value.trim();
    renderCurrent();
  },
  "team-import"() {
    const input = $("#team-import-files");
    if (input) {
      input.value = "";
      input.click();
    }
  },
  "team-add-self"() {
    const latest = latestByTest(state.results);
    uiState.teamMembers.push({
      name: "Мой профиль",
      belbin: getLeadText(latest.belbin),
      thomas: getLeadText(latest.thomas),
      biotime: getLeadText(latest.biotime),
      holland: getLeadText(latest.holland),
    });
    renderCurrent();
    showToast("Ваш профиль добавлен в команду");
  },
  "team-demo"() {
    uiState.teamMembers = [
      { name: "Анна (PM)", belbin: "Председатель + Исследователь ресурсов", thomas: "Сотрудничество", biotime: "Медведь", holland: "Предпринимательский" },
      { name: "Дмитрий (Tech Lead)", belbin: "Эксперт + Творец", thomas: "Компромисс", biotime: "Волк", holland: "Интеллектуальный" },
      { name: "Елена (Дизайнер)", belbin: "Творец + Душа команды", thomas: "Приспособление", biotime: "Медведь", holland: "Артистический" },
      { name: "Игорь (Разработчик)", belbin: "Исполнитель", thomas: "Избегание", biotime: "Лев", holland: "Реалистический" },
    ];
    renderCurrent();
    showToast("Загружена демо-команда (4 участника)");
  },
  "team-remove"(el) {
    const idx = Number(el.dataset.index);
    if (Number.isInteger(idx) && idx >= 0) {
      uiState.teamMembers.splice(idx, 1);
      renderCurrent();
    }
  },
  "team-clear"() {
    uiState.teamMembers = [];
    renderCurrent();
  },
  "open-category"(el) {
    router.navigate({ name: "category", cat: el.dataset.cat });
  },
  "open-search"() {
    openSearch();
  },
  "search-close"() {
    closeSearch();
  },
  "news-goto"(el) {
    setHeroNews(Number(el.dataset.index));
  },
  history() {
    router.navigate({ name: "history" });
  },
  settings() {
    router.navigate({ name: "settings" });
  },
  async share(el, meta) {
    if (!meta) return;
    try {
      const [test, share] = await Promise.all([
        loadTestModule(meta.id),
        ensureShareModule(),
      ]);
      if (!test) return;
      const record = el.dataset.rid
        ? state.results.find((r) => r.id === el.dataset.rid)
        : null;
      const answers = record ? record.answers : getTestInput(state, test);
      const computed = test.compute(answers);
      await share.openShareDialog(test, computed, record, showToast);
    } catch (err) {
      console.error(err);
      showToast("Не удалось подготовить картинку");
    }
  },
  "share-close"() {
    if (shareModule) shareModule.closeShareDialog();
    else {
      const dlg = $("#share-dlg");
      if (dlg && dlg.open) dlg.close();
    }
  },
  async "share-send"() {
    if (shareModule) await shareModule.handleShareSend(showToast);
  },
  async "share-copy-img"() {
    if (shareModule) await shareModule.handleShareCopyImg(showToast);
  },
  async "share-copy-text"() {
    if (shareModule) await shareModule.handleShareCopyText(showToast);
  },
  "set-theme"(el) {
    state.theme = el.dataset.value;
    persistNow();
    renderCurrent();
  },
  "toggle-theme"() {
    state.theme = resolvedTheme() === "dark" ? "light" : "dark";
    persistNow();
    renderCurrent();
  },
  "scroll-top"() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  },
  "footer-stub"(el) {
    const label = el.dataset.label || "Раздел";
    showToast(`${label} — скоро появится`);
  },
  "ws-toggle"(el, meta) {
    if (!meta || meta.kind !== "workshop") return;
    const data = state.answers[meta.id] || (state.answers[meta.id] = {});
    const key = el.dataset.key;
    const val = el.dataset.value;
    if (!key || !val) return;
    const list = Array.isArray(data[key]) ? [...data[key]] : [];
    if (list.includes(val)) {
      data[key] = list.filter((x) => x !== val);
      if (key === "skills") {
        if (data.skillA === val) data.skillA = "";
        if (data.skillB === val) data.skillB = "";
      }
      if (key === "deepAreas") {
        if (data.depthRatings) delete data.depthRatings[val];
        if (Array.isArray(data.breadth) && data.breadth.includes(val)) {
          data.breadth = data.breadth.filter((x) => x !== val);
        }
      }
    } else {
      if (key === "deepAreas" && list.length >= 2) {
        showToast("Для вертикали выберите не больше двух областей");
        return;
      }
      if (
        key === "breadth" &&
        Array.isArray(data.deepAreas) &&
        data.deepAreas.includes(val)
      ) {
        showToast(
          "Эта область уже выбрана в глубину. Для горизонтали выберите смежный навык.",
        );
        return;
      }
      list.push(val);
      data[key] = list;
      if (key === "deepAreas") {
        data.depthRatings = data.depthRatings || {};
        if (!data.depthRatings[val]) data.depthRatings[val] = 3;
        if (Array.isArray(data.breadth) && data.breadth.includes(val)) {
          data.breadth = data.breadth.filter((x) => x !== val);
        }
      }
    }
    data.done = false;
    persistNow();
    renderCurrent();
  },
  "ws-add-skill"(el, meta) {
    if (!meta || meta.workshop !== "hybrid") return;
    const data = state.answers[meta.id] || (state.answers[meta.id] = {});
    const draft = trimStr(data.customDraft).slice(0, 60);
    if (!draft) {
      showToast("Введите свой навык");
      return;
    }
    if (!/^[\p{L}\p{N}][\p{L}\p{N}\s+&.,()/#-]{0,59}$/u.test(draft)) {
      showToast("Название навыка должно начинаться с буквы или цифры");
      return;
    }
    if ((data.skills || []).some((x) => x.toLowerCase() === draft.toLowerCase())) {
      showToast("Такой навык уже добавлен");
      return;
    }
    data.skills = [...(data.skills || []), draft].slice(0, 30);
    data.customDraft = "";
    data.done = false;
    persistNow();
    renderCurrent();
  },
  "ws-toggle-check"(el, meta) {
    if (!meta || meta.workshop !== "experiment") return;
    const data = state.answers[meta.id] || (state.answers[meta.id] = {});
    const val = el.dataset.value;
    if (!EXPERIMENT_CHECKS.some((c) => c.key === val)) return;
    const set = new Set(data.checks || []);
    if (set.has(val)) set.delete(val);
    else set.add(val);
    data.checks = [...set];
    data.done = false;
    persistNow();
    renderCurrent();
  },
  async "ws-save"(el, meta) {
    if (!meta || meta.kind !== "workshop") return;
    const data = state.answers[meta.id] || (state.answers[meta.id] = {});
    if (!isWorkshopReady(meta.workshop, data)) {
      const messages = {
        hybrid:
          "Выберите минимум два навыка, пару, продукт, аудиторию и результат.",
        "golden-zone": "Отметьте хотя бы один пункт в каждом из трёх кругов.",
        "t-shaped":
          "Выберите 1–2 области глубины, оцените их и добавьте минимум два смежных навыка.",
        pitch:
          "Заполните роль, два навыка, аудиторию, результат, пример проекта и метрику.",
        experiment:
          "Заполните гипотезу, аудиторию, проблему, эксперимент и критерий успеха.",
      };
      showToast(messages[meta.workshop] || "Заполните обязательные поля.");
      return;
    }
    const test = await loadTestModule(meta.id);
    if (!test) return;
    data.done = true;
    persistNow();
    const record = saveResultRecord(test);
    router.navigate({ name: "result", id: test.id, rid: record.id });
  },
  async "copy-workshop-text"(el, meta) {
    if (!meta || meta.workshop !== "pitch") return;
    const test = await loadTestModule(meta.id);
    if (!test) return;
    const record = el.dataset.rid
      ? state.results.find((r) => r.id === el.dataset.rid)
      : latestResult(meta.id);
    const answers = record ? record.answers : state.answers[meta.id] || {};
    const computed = test.compute(answers);
    try {
      await navigator.clipboard.writeText(computed.text);
      trackEvent("result_share", { test_id: meta.id, method: "copy_pitch" });
      showToast("Питч скопирован");
    } catch {
      showToast("Не удалось скопировать текст");
    }
  },
  "open-test"(el, meta) {
    if (meta) router.navigate({ name: "test", id: meta.id });
  },
  async "open-result"(el, meta) {
    if (!meta) return;
    let rid = el.dataset.rid;
    if (!rid) {
      if (!isComplete(meta, state) && !latestResult(meta.id)) {
        router.navigate({ name: "test", id: meta.id });
        return;
      }
      if (isComplete(meta, state)) {
        const test = await loadTestModule(meta.id);
        rid = test ? saveResultRecord(test).id : latestResult(meta.id)?.id;
      } else {
        rid = latestResult(meta.id)?.id;
      }
    }
    if (rid) router.navigate({ name: "result", id: meta.id, rid });
  },
  async restart(el, meta) {
    if (!meta) return;
    if (isComplete(meta, state)) {
      const test = await loadTestModule(meta.id);
      if (test) saveResultRecord(test);
    }
    clearTestProgress(meta);
    router.navigate({ name: "test", id: meta.id });
  },
  "toggle-grid"() {
    uiState.showGrid = !uiState.showGrid;
    renderCurrent();
  },
  "toggle-table"() {
    uiState.showTable = !uiState.showTable;
    renderCurrent();
  },
  answer(el, meta) {
    const test = meta && loadedTests.get(meta.id);
    if (test) answerQuestion(test, el.dataset.value);
  },
  prev(el, meta) {
    const test = meta && loadedTests.get(meta.id);
    if (test) gotoQuestion(test, uiState.q - 1);
  },
  next(el, meta) {
    const test = meta && loadedTests.get(meta.id);
    if (test) gotoQuestion(test, uiState.q + 1);
  },
  goto(el, meta) {
    const test = meta && loadedTests.get(meta.id);
    if (test) gotoQuestion(test, Number(el.dataset.index));
  },
  "goto-missing"(el, meta) {
    const test = meta && loadedTests.get(meta.id);
    if (!test) return;
    const missing = firstMissingQuestion(test);
    if (missing >= 0) gotoQuestion(test, missing);
  },
  "bel-inc"(el, meta) {
    const test = meta && loadedTests.get(meta.id);
    if (test) adjustBelbin(test, Number(el.dataset.i), 1);
  },
  "bel-dec"(el, meta) {
    const test = meta && loadedTests.get(meta.id);
    if (test) adjustBelbin(test, Number(el.dataset.i), -1);
  },
  "bel-goto"(el, meta) {
    const test = meta && loadedTests.get(meta.id);
    if (!test) return;
    cancelAutoAdvance();
    setBelbinSection(test, Number(el.dataset.index));
    renderCurrent({ enter: true, focus: "#q-card" });
  },
  "bel-prev"(el, meta) {
    const test = meta && loadedTests.get(meta.id);
    if (!test) return;
    cancelAutoAdvance();
    setBelbinSection(test, uiState.q - 1);
    renderCurrent({ enter: true, focus: "#q-card" });
  },
  "bel-next"(el, meta) {
    const test = meta && loadedTests.get(meta.id);
    if (!test) return;
    cancelAutoAdvance();
    setBelbinSection(test, uiState.q + 1);
    renderCurrent({ enter: true, focus: "#q-card" });
  },
  "bel-clear"(el, meta) {
    if (!meta || !state.answers[meta.id]) return;
    cancelAutoAdvance();
    delete state.answers[meta.id][uiState.q];
    persistNow();
    renderCurrent({ focus: "#q-card" });
  },
  async "reset-test"(el, meta) {
    const test = meta && (await loadTestModule(meta.id));
    if (test) await resetTestProgress(test);
  },
  async finish(el, meta) {
    const test = meta && (await loadTestModule(meta.id));
    if (test) finishTest(test);
  },
  "matrix-obj"(el, meta) {
    if (!meta) return;
    const bucket = state.answers[meta.id] || (state.answers[meta.id] = {});
    bucket.object = el.dataset.value;
    persistNow();
    renderCurrent();
  },
  "matrix-act"(el, meta) {
    if (!meta) return;
    const bucket = state.answers[meta.id] || (state.answers[meta.id] = {});
    bucket.activity = el.dataset.value;
    persistNow();
    renderCurrent();
  },
  async "save-matrix"(el, meta) {
    if (!meta || !isComplete(meta, state)) return;
    const test = await loadTestModule(meta.id);
    if (!test) return;
    const record = saveResultRecord(test);
    showToast("Результат сохранён");
    router.navigate({ name: "result", id: test.id, rid: record.id });
  },
  "motive-pick"(el, meta) {
    const test = meta && loadedTests.get(meta.id);
    if (test) pickMotive(test, Number(el.dataset.value));
  },
  "motive-back"(el, meta) {
    const test = meta && loadedTests.get(meta.id);
    if (test) undoMotive(test);
  },
  async "save-tournament"(el, meta) {
    if (!meta || !isComplete(meta, state)) return;
    const test = await loadTestModule(meta.id);
    if (!test) return;
    const record = saveResultRecord(test);
    showToast("Результат сохранён");
    router.navigate({ name: "result", id: test.id, rid: record.id });
  },
  async "save-note"(el, meta) {
    if (!meta) return;
    if (!((state.notes[meta.id] || "").trim())) {
      showToast("Сначала что-нибудь напишите");
      return;
    }
    const test = await loadTestModule(meta.id);
    if (!test) return;
    const record = saveResultRecord(test);
    showToast("Сохранено в результаты");
    router.navigate({ name: "result", id: test.id, rid: record.id });
  },
  async "delete-result"(el) {
    const rid = el.dataset.rid;
    if (!(await confirmDialog("Удалить эту запись?", "Удалить", true))) return;
    const record = state.results.find((r) => r.id === rid);
    state.results = state.results.filter((r) => r.id !== rid);
    const meta = record && getTest(record.testId);
    if (meta && isComplete(meta, state)) {
      const test = await loadTestModule(meta.id);
      if (test && answersMatchRecord(test, record)) {
        clearTestProgress(meta);
      }
    }
    persistNow();
    if (route.name === "result") router.navigate({ name: "history" });
    else renderCurrent();
  },
  async "clear-results"() {
    if (!(await confirmDialog("Удалить все результаты?", "Удалить всё", true))) {
      return;
    }
    state.results = [];
    registry.forEach((meta) => {
      if (isComplete(meta, state)) {
        delete state.answers[meta.id];
        if (meta.kind === "reflection") delete state.notes[meta.id];
        state.pos[meta.id] = 0;
      }
    });
    persistNow();
    renderCurrent();
  },
  async "clear-all"() {
    if (
      !(await confirmDialog(
        "Удалить все данные — ответы, заметки и результаты? Вернуть их не получится.",
        "Удалить всё",
        true,
      ))
    ) {
      return;
    }
    const theme = state.theme;
    state = emptyState();
    state.theme = theme;
    persistNow();
    router.navigate({ name: "home" });
    showToast("Данные удалены");
  },
  export() {
    const content = exportState(state);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type: "application/json" }));
    a.download = `proforient-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    trackEvent("data_export", { results_count: state.results.length });
  },
  import() {
    const input = $("#import-file");
    if (input) {
      input.value = "";
      input.click();
    }
  },
};

// Делегирование кликов
document.addEventListener("click", (event) => {
  const shareDlg = $("#share-dlg");
  if (shareDlg && event.target === shareDlg) {
    shareDlg.close();
    return;
  }
  const searchDlg = $("#search-dlg");
  if (searchDlg && event.target === searchDlg) {
    searchDlg.close();
    return;
  }
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const handler = actions[el.dataset.action];
  if (!handler) return;
  const meta = getTest(el.dataset.id) || (route.id ? getTest(route.id) : null);
  handler(el, meta);
});

// Делегирование ввода
document.addEventListener("input", (event) => {
  const target = event.target;
  if (target.id === "search-input") {
    updateSearchResults(target.value);
    return;
  }
  if (target.id === "compare-name") {
    uiState.compareName = String(target.value || "").slice(0, 40);
    renderCurrent({ focus: "#compare-name" });
    return;
  }
  if (target.dataset && target.dataset.navSlider) {
    uiState.navSliders[target.dataset.navSlider] = Number(target.value);
    renderCurrent({ focus: `[data-nav-slider="${target.dataset.navSlider}"]` });
    return;
  }
  const wsField = target.closest && target.closest("[data-ws-field]");
  if (wsField) {
    const meta = getTest(wsField.dataset.id);
    if (meta && meta.kind === "workshop") {
      const data = state.answers[meta.id] || (state.answers[meta.id] = {});
      data[wsField.dataset.wsField] = String(wsField.value || "").slice(0, 2000);
      if (data.done) data.done = false;
      scheduleSave();
      updateWorkshopPreview(meta, state);
    }
    return;
  }

  const noteArea = target.closest && target.closest("textarea[data-note]");
  if (noteArea) {
    state.notes[noteArea.dataset.note] = noteArea.value.slice(0, MAX_NOTE_LEN);
    scheduleSave();
    const status = $("#note-status");
    if (status) status.textContent = "Сохранено автоматически";
  }
});

// Делегирование изменений
document.addEventListener("change", (event) => {
  const target = event.target;
  const wsControl =
    target.closest && target.closest("[data-ws-field], [data-ws-nested]");
  if (wsControl) {
    const meta = getTest(wsControl.dataset.id);
    if (meta && meta.kind === "workshop") {
      const data = state.answers[meta.id] || (state.answers[meta.id] = {});
      if (wsControl.dataset.wsNested) {
        data[wsControl.dataset.wsNested] = data[wsControl.dataset.wsNested] || {};
        data[wsControl.dataset.wsNested][wsControl.dataset.wsNestedKey] = Number(
          wsControl.value,
        );
      } else {
        data[wsControl.dataset.wsField] = String(wsControl.value || "").slice(
          0,
          2000,
        );
      }
      if (data.done) data.done = false;
      persistNow();
      updateWorkshopPreview(meta, state);
    }
    return;
  }

  if (target.matches && target.matches('input[data-setting="autoAdvance"]')) {
    state.autoAdvance = target.checked;
    persistNow();
    return;
  }

  if (target.id === "team-import-files") {
    const files = [...(target.files || [])];
    if (!files.length) return;
    Promise.all(
      files.map(
        (file) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => {
              try {
                const parsed = validateState(JSON.parse(reader.result));
                const latest = latestByTest(parsed.results);
                const cleanName = file.name.replace(/\.json$/i, "").replace(/^proforient-/i, "Участник ");
                resolve({
                  name: cleanName.slice(0, 40),
                  belbin: getLeadText(latest.belbin),
                  thomas: getLeadText(latest.thomas),
                  biotime: getLeadText(latest.biotime),
                  holland: getLeadText(latest.holland),
                });
              } catch {
                resolve(null);
              }
            };
            reader.onerror = () => resolve(null);
            reader.readAsText(file);
          }),
      ),
    ).then((loaded) => {
      const valid = loaded.filter(Boolean);
      if (!valid.length) {
        showToast("Не удалось прочитать JSON-файлы");
        return;
      }
      uiState.teamMembers.push(...valid);
      renderCurrent();
      showToast(`Добавлено участников: ${valid.length}`);
    });
    return;
  }

  if (target.id === "import-file") {
    const file = target.files && target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("Файл слишком большой");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      let nextState;
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new Error("неверная структура");
        }
        nextState = validateState(parsed);
      } catch (err) {
        showToast("Не удалось прочитать файл: " + err.message);
        return;
      }
      const ok = await confirmDialog(
        `Заменить текущие данные данными из файла? Результатов в файле: ${nextState.results.length}.`,
        "Заменить",
      );
      if (ok) {
        state = nextState;
        persistNow();
        trackEvent("data_import", { results_count: state.results.length });
        router.navigate({ name: "home" });
        showToast("Данные импортированы");
      }
    };
    reader.onerror = () => showToast("Не удалось прочитать файл");
    reader.readAsText(file);
  }
});

// Горячие клавиши при прохождении тестов
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (isSearchOpen()) closeSearch();
    else openSearch();
    return;
  }
  if (isSearchOpen()) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveSearchActive(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveSearchActive(-1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      pickSearchActive();
    }
    return;
  }
  if (
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.shiftKey ||
    (event.target.matches && event.target.matches("textarea, input, select"))
  ) {
    return;
  }
  const dlg = $("#dlg");
  const shareDlg = $("#share-dlg");
  if ((dlg && dlg.open) || (shareDlg && shareDlg.open) || route.name !== "test") {
    return;
  }
  const test = loadedTests.get(route.id);
  if (!test) return;

  if (test.kind === "tournament") {
    const picks = (state.answers[test.id] && state.answers[test.id].picks) || [];
    const progress = tournamentProgress(picks, test.motives.length);
    if (!progress.done && (event.key === "1" || event.key === "2")) {
      event.preventDefault();
      pickMotive(test, progress.current[Number(event.key) - 1]);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      undoMotive(test);
    }
    return;
  }

  if (test.kind === "swipe") {
    if (event.key === "1") {
      event.preventDefault();
      answerSwipe(test, "no");
    } else if (event.key === "2") {
      event.preventDefault();
      answerSwipe(test, "maybe");
    } else if (event.key === "3") {
      event.preventDefault();
      answerSwipe(test, "ok");
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      actions["swipe-prev"](null, test);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      actions["swipe-next"](null, test);
    }
    return;
  }

  if (!isQuestionKind(test)) return;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    gotoQuestion(test, uiState.q - 1);
    return;
  }
  if (event.key === "ArrowRight") {
    event.preventDefault();
    gotoQuestion(test, uiState.q + 1);
    return;
  }

  const num = Number(event.key);
  if (!Number.isInteger(num) || num < 1) return;
  if (test.kind === "binary" && num <= 2) {
    event.preventDefault();
    answerQuestion(test, num === 1 ? "yes" : "no");
  } else if (test.kind === "pairs" && num <= 2) {
    event.preventDefault();
    answerQuestion(test, num === 1 ? "a" : "b");
  } else if (test.kind === "choice") {
    const q = test.questions[uiState.q];
    const optCount = q && q.options ? q.options.length : 3;
    if (num <= optCount) {
      event.preventDefault();
      answerQuestion(test, String(num - 1));
    }
  }
});

// Инициализация
applyTheme();
initAnalytics(ANALYTICS_CONFIG);
router.start();

// Регистрация офлайн Service Worker (PWA)
if (
  typeof navigator !== "undefined" &&
  "serviceWorker" in navigator &&
  typeof location !== "undefined" &&
  /^https?:$/.test(location.protocol)
) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
