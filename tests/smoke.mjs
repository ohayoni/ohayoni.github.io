import assert from "node:assert/strict";
import fs from "node:fs";
import { registry } from "../src/data/registry.js";
import { categories } from "../src/data/categories.js";
import { SKILLS, isWorkshopReady } from "../src/data/workshop-shared.js";
import { emptyState } from "../src/state.js";
import { renderHome, renderCategory } from "../src/ui/home.js";
import { renderTestView } from "../src/ui/test-views.js";
import { renderWorkshopView } from "../src/ui/workshop-views.js";
import { renderResultView } from "../src/ui/result-views.js";
import { renderHistory } from "../src/ui/history.js";
import { renderSettings } from "../src/ui/settings.js";

// 1. Проверяем целостность реестра и категорий
assert.equal(registry.length, 19);
assert.equal(categories.length, 3);
const catTestIds = categories.flatMap((c) => c.tests);
assert.equal(new Set(catTestIds).size, registry.length);
for (const cat of categories) {
  for (const id of cat.tests) {
    assert.ok(registry.some((x) => x.id === id), `missing ${id} in registry`);
  }
}

// 2. Проверяем, что SVG-иконки из реестра и категорий существуют в index.html
const indexHtml = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
for (const c of categories) {
  assert.ok(indexHtml.includes(`id="i-${c.icon}"`), `missing icon i-${c.icon}`);
}
for (const item of registry) {
  assert.ok(indexHtml.includes(`id="i-${item.icon}"`), `missing icon i-${item.icon}`);
}

// 3. Проверяем, что src/main.js не импортирует тесты или share.js статически
const mainSource = fs.readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
assert.ok(!/^\s*import\s+.*["']\.\/tests\//m.test(mainSource), "main.js must not statically import src/tests/*");
assert.ok(!/^\s*import\s+.*["']\.\/share\.js["']/m.test(mainSource), "main.js must not statically import src/share.js");

// 4. Проверяем загрузку, расчёт и рендер всех 19 методик
const sampleWorkshopAnswers = {
  hybrid: {
    skills: [SKILLS[0], SKILLS[1], SKILLS[2]],
    skillA: SKILLS[0],
    skillB: SKILLS[1],
    product: "Сервис аналитики",
    audience: "продуктовые команды",
    outcome: "быстрее проверять гипотезы",
    done: true,
  },
  "golden-zone": {
    likes: [SKILLS[0], SKILLS[1]],
    paid: [SKILLS[1], SKILLS[2]],
    strengths: [SKILLS[1], SKILLS[3]],
    done: true,
  },
  "t-shaped": {
    deepAreas: [SKILLS[0]],
    depthRatings: { [SKILLS[0]]: 4 },
    breadth: [SKILLS[1], SKILLS[2], SKILLS[3]],
    done: true,
  },
  pitch: {
    role: "дизайнер",
    skill1: "исследования",
    skill2: "аналитика",
    audience: "продуктовых команд",
    outcome: "ускорять запуск фич",
    example: "редизайн онбординга",
    metric: "сократил время прохождения",
    done: true,
  },
  experiment: {
    hypothesis: "Стык дизайна и аналитики востребован",
    audience: "продакт-менеджеры",
    problem: "не хватает быстрых прототипов",
    experiment: "собрать 1 кейс за выходные",
    metric: "3 содержательных отзыва",
    checks: ["market", "interviews"],
    done: true,
  },
};

const state = emptyState();

for (const item of registry) {
  const mod = await item.loader();
  const test = mod.default;
  assert.ok(test, `empty module for ${item.id}`);
  assert.equal(test.id, item.id);
  assert.equal(test.kind, item.kind);
  assert.equal(typeof test.compute, "function", `${item.id} missing compute()`);

  let answers = {};
  if (test.kind === "binary") {
    assert.equal(test.questions.length, item.totalSteps);
    answers = Object.fromEntries(test.questions.map((_, i) => [i, "yes"]));
  } else if (test.kind === "choice") {
    assert.equal(test.questions.length, item.totalSteps);
    answers = Object.fromEntries(test.questions.map((_, i) => [i, 0]));
  } else if (test.kind === "pairs") {
    assert.equal(test.questions.length, item.totalSteps);
    answers = Object.fromEntries(test.questions.map((_, i) => [i, "a"]));
  } else if (test.kind === "points") {
    assert.equal(test.sections.length, item.totalSteps);
    answers = Object.fromEntries(
      test.sections.map((_, i) => [i, [test.pointsPer, 0, 0, 0, 0, 0, 0, 0]]),
    );
  } else if (test.kind === "matrix") {
    answers = { object: test.objects[0], activity: test.activities[0] };
  } else if (test.kind === "tournament") {
    assert.equal(test.motives.length, 16);
    answers = { picks: [0, 2, 4, 6, 8, 10, 12, 14, 0, 4, 8, 12, 0, 8, 0] };
  } else if (test.kind === "reflection") {
    answers = { text: "Тестовая заметка" };
  } else if (test.kind === "workshop") {
    answers = sampleWorkshopAnswers[test.workshop];
    assert.ok(isWorkshopReady(test.workshop, answers), `${item.id} sample not ready`);
  }

  const computed = test.compute(answers);
  assert.ok(computed && computed.lead && computed.lead.name, `${item.id} empty lead.name`);

  // Проверяем рендер прохождения и результата
  state.answers[item.id] = answers;
  if (item.kind === "reflection") state.notes[item.id] = answers.text;
  const viewHtml =
    test.kind === "workshop"
      ? renderWorkshopView(test, state)
      : renderTestView(test, state, { q: 0, showGrid: true, showTable: true });
  assert.ok(viewHtml.includes(test.title), `${item.id} test view missing title`);

  const record = {
    id: `rec-${item.id}`,
    testId: item.id,
    date: new Date().toISOString(),
    answers,
    leadSummary: {
      name: computed.lead.name,
      value: computed.lead.value ?? null,
      level: computed.lead.level || "",
    },
  };
  state.results.push(record);

  const resultHtml = renderResultView(test, record, computed);
  assert.ok(resultHtml.includes(test.title), `${item.id} result view missing title`);
}

// 5. Проверяем рендер главной, категорий, истории и настроек
const homeHtml = renderHome(state, (_meta, rec) => rec.leadSummary?.name || "");
assert.ok(homeHtml.includes("Ваш профиль"), "home missing profile block");
for (const cat of categories) {
  const catHtml = renderCategory(cat, state);
  assert.ok(catHtml.includes(cat.title), `category ${cat.id} missing title`);
}
const histHtml = renderHistory(state.results, (_meta, rec) => rec.leadSummary || {});
assert.ok(histHtml.includes("Результаты"), "history missing heading");
const settingsHtml = renderSettings(state);
assert.ok(settingsHtml.includes("Настройки"), "settings missing heading");

console.log(`OK: ${registry.length} modules, ${categories.length} categories, full compute & UI smoke passed`);
