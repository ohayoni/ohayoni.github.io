import assert from "node:assert/strict";
import { parseRoute, routeToHash } from "../src/router.js";
import {
  exportState,
  loadState,
  saveState,
  sanitizeTestAnswers,
  validateState,
} from "../src/state.js";
import { SIZE } from "../src/share.js";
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

// Роутинг
assert.equal(parseRoute("#/test/thinking").id, "thinking");
assert.equal(parseRoute("#/category/interests").cat, "interests");
assert.equal(parseRoute("#/result/thinking/abc123").rid, "abc123");
assert.equal(parseRoute("#/bogus").name, "not-found");
assert.equal(routeToHash({ name: "category", cat: "interests" }), "#/category/interests");
assert.equal(routeToHash({ name: "result", id: "thinking", rid: "abc123" }), "#/result/thinking/abc123");

// Размеры share-карточки
assert.deepEqual(SIZE, { width: 1080, height: 1350 });

// Ленивый реестр и валидация ответов
assert.equal(registry.length, 20);
assert.ok(registry.every((x) => typeof x.loader === "function" && x.title && x.icon && x.kind));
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

console.log("OK: core state, migration, validation, routes, canvas dimensions, lazy module graph");
