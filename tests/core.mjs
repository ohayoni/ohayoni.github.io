import assert from "node:assert/strict";
import { parseRoute, routeToHash, routeToPath } from "../src/router.js";
import {
  exportState,
  loadState,
  saveState,
  sanitizeTestAnswers,
  validateState,
} from "../src/state.js";
import { SIZE, formatShareText } from "../src/share.js";
import { registry } from "../src/data/registry.js";
import { getAssessment, createResult } from "../src/core/assessment.js";

// Миграция с proforient.v2 -> proforient.v3
const storage = {
  data: new Map([
    ["proforient.v2", JSON.stringify({ theme: "dark", autoAdvance: false })],
  ]),
  getItem(k) {
    return this.data.get(k) ?? null;
  },
  setItem(k, v) {
    this.data.set(k, v);
  },
};
assert.equal(loadState(storage).theme, "dark");
assert.equal(loadState(storage).autoAdvance, false);

// Валидация состояния и лимит 500 результатов
const manyResults = Array.from({ length: 600 }, (_, i) => ({
  id: `r-${i}`,
  testId: "thinking",
  date: "2026-01-01T00:00:00.000Z",
  answers: {},
}));
saveState({ theme: "invalid", results: manyResults }, storage);
assert.equal(JSON.parse(storage.getItem("proforient.v3")).theme, "system");
assert.equal(validateState({ results: manyResults }).results.length, 500);
assert.equal(validateState({ results: [null, 1, "bad", []] }).results.length, 0);

// Экспорт JSON
const exported = JSON.parse(exportState(loadState(storage)));
assert.equal(exported.app, "proforient");
assert.equal(exported.version, 3);

// Роутинг (hash и чистые SEO-пути)
assert.equal(parseRoute("#/test/thinking").id, "thinking");
assert.equal(parseRoute("/test/thinking/").id, "thinking");
assert.equal(parseRoute("#/category/interests").cat, "interests");
assert.equal(parseRoute("/category/interests/").cat, "interests");
assert.equal(parseRoute("#/result/thinking/abc123").rid, "abc123");
assert.equal(parseRoute("/result/thinking/abc123/").rid, "abc123");
assert.equal(parseRoute("#/bogus").name, "not-found");
assert.equal(routeToHash({ name: "category", cat: "interests" }), "#/category/interests");
assert.equal(routeToHash({ name: "result", id: "thinking", rid: "abc123" }), "#/result/thinking/abc123");
assert.equal(routeToPath({ name: "home" }), "/");
assert.equal(routeToPath({ name: "category", cat: "interests" }), "/category/interests/");
assert.equal(routeToPath({ name: "test", id: "thinking" }), "/test/thinking/");

// Размеры share-карточки
assert.deepEqual(SIZE, { width: 1080, height: 1350 });

// Ленивый реестр и валидация ответов
assert.equal(registry.length, 23);
assert.ok(registry.every((x) => typeof x.loader === "function" && x.title && x.icon && x.kind && x.duration && x.preview));
const thinking = await getAssessment("thinking");
assert.equal(thinking.id, "thinking");
assert.deepEqual(
  sanitizeTestAnswers(thinking, { 0: "yes", 1: "invalid", 2: "no" }),
  { 0: "yes", 2: "no" },
);

// Тест на биовремя (Bio-Time Quiz): проверка всех 4 хронотипов и границ
const biotime = await getAssessment("biotime");
assert.equal(biotime.questions.length, 30);
const makeBiotime = (trueCount, rhythmOption) => {
  const ans = {};
  for (let i = 0; i < 10; i++) ans[i] = i < trueCount ? 0 : 1;
  for (let i = 10; i < 30; i++) ans[i] = rhythmOption;
  return ans;
};
assert.equal(biotime.compute(makeBiotime(7, 1)).lead.name, "Дельфин");
assert.equal(biotime.compute(makeBiotime(6, 0)).lead.name, "Лев");
assert.equal(biotime.compute(makeBiotime(0, 1)).lead.name, "Медведь");
assert.equal(biotime.compute(makeBiotime(0, 2)).lead.name, "Волк");
// Границы 32->33 и 47->48
const b32 = makeBiotime(0, 0);
for (let i = 10; i < 22; i++) b32[i] = 1; // 12*2 + 8*1 = 32
assert.equal(biotime.compute(b32).lead.name, "Лев");
b32[22] = 1; // 33
assert.equal(biotime.compute(b32).lead.name, "Медведь");
const b47 = makeBiotime(0, 1);
for (let i = 10; i < 17; i++) b47[i] = 2; // 7*3 + 13*2 = 47
assert.equal(biotime.compute(b47).lead.name, "Медведь");
b47[17] = 2; // 48
assert.equal(biotime.compute(b47).lead.name, "Волк");
// Валидация 2-вариантных (0..9) и 3-вариантных (10..29) вопросов
assert.deepEqual(
  sanitizeTestAnswers(biotime, { 0: 0, 1: 2, 10: 2, 11: 3 }),
  { 0: 0, 10: 2 },
);
assert.equal(
  createResult({ id: "x" }, {}, () => ({ name: "ok" })).leadSummary.name,
  "ok",
);

// Тест «Как вы относитесь к критике?» — проверка 16 вопросов, границ 18->19, 32->33 и максимума 45
const criticism = await getAssessment("criticism");
assert.equal(criticism.questions.length, 16);
const pickMax = Object.fromEntries(
  criticism.questions.map((q, i) => [
    i,
    q.options.reduce((best, opt, idx, arr) => (opt.score > arr[best].score ? idx : best), 0),
  ]),
);
const pickMin = Object.fromEntries(
  criticism.questions.map((q, i) => [
    i,
    q.options.reduce((best, opt, idx, arr) => (opt.score < arr[best].score ? idx : best), 0),
  ]),
);
const critMax = criticism.compute(pickMax);
assert.equal(critMax.total, 45);
assert.equal(critMax.giving, 24);
assert.equal(critMax.receiving, 21);
assert.equal(critMax.lead.name, "Деловое отношение к критике");
const critMin = criticism.compute(pickMin);
assert.equal(critMin.lead.name, "Эмоциональное отношение к критике");
// Проверка границ: 18 -> 19 и 32 -> 33
const pickScore = (target) => {
  const ans = { ...pickMin };
  let cur = criticism.compute(ans).total;
  for (let i = 0; i < criticism.questions.length && cur < target; i++) {
    const curScore = criticism.questions[i].options[ans[i]].score;
    const opts = criticism.questions[i].options
      .map((o, idx) => ({ idx, diff: o.score - curScore }))
      .filter((x) => x.diff > 0 && cur + x.diff <= target)
      .sort((a, b) => b.diff - a.diff);
    if (opts.length) {
      ans[i] = opts[0].idx;
      cur += opts[0].diff;
    }
  }
  assert.equal(criticism.compute(ans).total, target);
  return ans;
};
assert.equal(criticism.compute(pickScore(18)).lead.name, "Эмоциональное отношение к критике");
assert.equal(criticism.compute(pickScore(19)).lead.name, "Терпимое отношение к критике");
assert.equal(criticism.compute(pickScore(32)).lead.name, "Терпимое отношение к критике");
assert.equal(criticism.compute(pickScore(33)).lead.name, "Деловое отношение к критике");
assert.deepEqual(sanitizeTestAnswers(criticism, { 0: 0, 1: 2, 2: 3, 3: -1 }), { 0: 0, 1: 2 });

// Тест Томаса: каждая из 5 шкал встречается 12 раз, каждая пара — 3 раза, max = 12
const thomas = await getAssessment("thomas");
const thomasScaleCounts = {};
const thomasPairCounts = {};
for (const q of thomas.questions) {
  thomasScaleCounts[q.a.c] = (thomasScaleCounts[q.a.c] || 0) + 1;
  thomasScaleCounts[q.b.c] = (thomasScaleCounts[q.b.c] || 0) + 1;
  const pairKey = [q.a.c, q.b.c].sort().join("-");
  thomasPairCounts[pairKey] = (thomasPairCounts[pairKey] || 0) + 1;
}
assert.equal(Object.keys(thomasScaleCounts).length, 5);
assert.ok(Object.values(thomasScaleCounts).every((n) => n === 12));
assert.equal(Object.keys(thomasPairCounts).length, 10);
assert.ok(Object.values(thomasPairCounts).every((n) => n === 3));
const thomasRes = thomas.compute(Object.fromEntries(thomas.questions.map((_, i) => [i, "a"])));
assert.ok(thomasRes.scales.every((s) => s.max === 12));

// formatShareText не падает, если value > max (например, у Белбина > 30)
globalThis.location = { protocol: "file:", origin: "", pathname: "" };
const shareTxt = formatShareText({
  title: "Командные роли",
  eyebrow: "Главное",
  lead: "Творец",
  badges: [],
  bars: [{ name: "Творец", value: 50, max: 30 }],
  chips: [],
  chipsTitle: "",
});
assert.ok(shareTxt.includes("████████ 50/30 Творец"));

// Новые роуты: profile, compare, team, about, updates
assert.equal(parseRoute("#/profile").name, "profile");
assert.equal(parseRoute("/team/").name, "team");
assert.equal(parseRoute("/about/").name, "about");
assert.equal(parseRoute("#/compare/abc123").token, "abc123");
assert.equal(parseRoute("#/updates").name, "updates");
assert.equal(parseRoute("/updates/profile-and-ai-manual/").id, "profile-and-ai-manual");
assert.equal(routeToPath({ name: "updates", id: "profile-and-ai-manual" }), "/updates/profile-and-ai-manual/");
assert.equal(routeToHash({ name: "updates", id: "" }), "#/updates");

// Валидация seenUpdates и seenFeatures в состоянии
const validatedOnboarding = validateState({
  seenUpdates: ["profile-and-ai-manual", "profile-and-ai-manual", "bad slug!", 123],
  seenFeatures: ["nav-updates", "home-tracks"],
});
assert.deepEqual(validatedOnboarding.seenUpdates, ["profile-and-ai-manual"]);
assert.deepEqual(validatedOnboarding.seenFeatures, ["nav-updates", "home-tracks"]);

// Новые движки: сводный профиль, сравнение (base64), команда, ICS, навигатор
const {
  buildAiPrompt,
  buildInterviewQuestions,
  buildProfileSynthesis,
  decodeCompareProfile,
  encodeCompareProfile,
  formatUserManualMarkdown,
  generateCareerSprintIcs,
  analyzeTeam,
} = await import("../src/core/profile-engine.js");
const { matchProfessions } = await import("../src/data/professions-catalog.js");

const demoState = {
  results: [
    { id: "r1", testId: "holland", date: "2026-01-01T00:00:00Z", answers: {}, leadSummary: { name: "Артистический" } },
    { id: "r2", testId: "leonhard", date: "2026-01-01T00:00:00Z", answers: {}, leadSummary: { name: "Педантичная" } },
    { id: "r3", testId: "biotime", date: "2026-01-01T00:00:00Z", answers: {}, leadSummary: { name: "Волк" } },
    { id: "r4", testId: "belbin", date: "2026-01-01T00:00:00Z", answers: {}, leadSummary: { name: "Творец" } },
    { id: "r5", testId: "thomas", date: "2026-01-01T00:00:00Z", answers: {}, leadSummary: { name: "Сотрудничество" } },
    { id: "r6", testId: "criticism", date: "2026-01-01T00:00:00Z", answers: {}, leadSummary: { name: "Деловое отношение к критике" } },
    { id: "r7", testId: "motives", date: "2026-01-01T00:00:00Z", answers: {}, leadSummary: { name: "Творческая самореализация" } },
    { id: "r8", testId: "anti-career", date: "2026-01-01T00:00:00Z", answers: { 0: "no", 2: "no", 6: "no" }, leadSummary: { name: "3 красных флага" } },
  ],
  notes: {},
};
const synth = buildProfileSynthesis(demoState);
assert.ok(synth.contradictions.length >= 1, "contradictions detector should find Artistic + Pedantic");
assert.ok(formatUserManualMarkdown(demoState).includes("Инструкция ко мне"));
assert.ok(buildAiPrompt(demoState).includes("Артистический"));
assert.ok(buildInterviewQuestions(demoState).length >= 7);
const token = encodeCompareProfile(demoState, "Максим");
const decoded = decodeCompareProfile(token);
assert.equal(decoded.name, "Максим");
assert.equal(decoded.holland, "Артистический");
const teamAnalysis = analyzeTeam([
  { name: "А", belbin: "Творец", thomas: "Сотрудничество", biotime: "Лев" },
  { name: "Б", belbin: "Исполнитель", thomas: "Компромисс", biotime: "Волк" },
]);
assert.ok(teamAnalysis.missingRoles.includes("Финишер"));
const ics = generateCareerSprintIcs({
  hypothesis: "Тест",
  metric: "3 отзыва",
  steps: [{ day: "День 1", title: "Старт", body: "Проверка" }],
});
assert.ok(ics.includes("BEGIN:VCALENDAR") && ics.includes("BEGIN:VEVENT"));
assert.ok(matchProfessions({ peopleSystems: 80, creativeStruct: 75, stabilityRisk: 40, depthBreadth: 40 }).length >= 20);

console.log("OK: core state, migration, validation, routes, canvas dimensions, lazy module graph");
