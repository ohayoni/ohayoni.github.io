import { categories } from "../data/categories.js";
import { getTest, registry } from "../data/registry.js";
import { answeredCount, getTestInput, isComplete, totalSteps } from "../state.js";
import { escapeHTML, formatDate, icon, pluralMethods } from "../utils.js";
import { renderProgress } from "./shell.js";

function latestResult(state, testId) {
  return state.results.find((item) => item.testId === testId) || null;
}

function renderCategoryCard(category, state) {
  const items = category.tests.map(getTest).filter(Boolean);
  const done = items.filter((item) => isComplete(item, state)).length;
  const newCount = items.filter((item) => item.isNew).length;
  const percent = items.length ? Math.round((done / items.length) * 100) : 0;

  return `<button class="cat-card fade" style="--cat:${category.color}" data-action="open-category" data-cat="${escapeHTML(category.id)}" aria-label="${escapeHTML(category.title)}: ${pluralMethods(items.length)}, пройдено ${done}">
    <span class="cat-icon" aria-hidden="true">${icon(category.icon)}</span>
    <span class="cat-main">
      <span class="cat-title">${escapeHTML(category.title)}</span>
      <span class="cat-desc">${escapeHTML(category.brief)}</span>
      <span class="cat-foot">
        <span class="cat-count">${pluralMethods(items.length)} · пройдено ${done}</span>
        ${newCount ? `<span class="badge badge-new">${newCount > 1 ? "Новинки" : "Новинка"}</span>` : ""}
        <span class="cat-bar" aria-hidden="true"><i style="width:${percent}%"></i></span>
      </span>
    </span>
    <span class="cat-arrow" aria-hidden="true">${icon("chevron-right")}</span>
  </button>`;
}

function renderTestCard(item, state) {
  const input = getTestInput(state, item);
  const doneSteps = answeredCount(item, input);
  const total = totalSteps(item);
  const complete = isComplete(item, state);
  const latest = latestResult(state, item.id);
  const inProgress = doneSteps > 0;

  const statusBadge = complete
    ? '<span class="badge badge-success">пройден</span>'
    : inProgress
      ? '<span class="badge badge-warning">в процессе</span>'
      : '<span class="badge">не начат</span>';

  const actions = complete
    ? `<button class="btn btn-outline btn-sm" data-action="open-result" data-id="${escapeHTML(item.id)}">${icon("eye")} Результат</button>
       <button class="btn btn-ghost btn-sm" data-action="restart" data-id="${escapeHTML(item.id)}">${icon("rotate-ccw")} Пройти снова</button>`
    : inProgress
      ? `<button class="btn btn-primary btn-sm" data-action="open-test" data-id="${escapeHTML(item.id)}">${icon("play")} Продолжить</button>`
      : `<button class="btn btn-primary btn-sm" data-action="open-test" data-id="${escapeHTML(item.id)}">${icon("play")} Начать</button>`;

  const tagBadge = item.isNew
    ? '<span class="badge badge-new">Новинка</span>'
    : item.badge
      ? `<span class="badge">${escapeHTML(item.badge)}</span>`
      : "";

  return `<div class="card test-card fade${item.isNew ? " is-new" : ""}">
    <div class="row-between">
      <div class="tc-icon" aria-hidden="true">${icon(item.icon)}</div>
      <span class="wrap" style="flex-wrap:nowrap;gap:6px;justify-content:flex-end">
        ${tagBadge}${statusBadge}
      </span>
    </div>
    <div>
      <h3>${escapeHTML(item.title)}</h3>
      <div class="tc-meta">${escapeHTML(item.meta)}</div>
    </div>
    <div class="tc-body">${escapeHTML(item.brief)}</div>
    ${inProgress && !complete ? renderProgress(doneSteps, total) : ""}
    <div class="row">
      ${actions}
      ${latest ? `<span class="tiny muted">${formatDate(latest.date)}</span>` : ""}
    </div>
  </div>`;
}

export function renderHome(state, getLeadName) {
  const profileRows = registry
    .map((item) => {
      const latest = latestResult(state, item.id);
      if (!latest || item.kind === "reflection") return "";
      const leadName = getLeadName(item, latest);
      if (!leadName) return "";
      return `<div class="profile-row">
        <span class="pr-icon" aria-hidden="true">${icon(item.icon)}</span>
        <div class="pr-main">
          <div class="tiny muted">${escapeHTML(item.title)}</div>
          <div class="small"><b>${escapeHTML(leadName)}</b></div>
        </div>
        <button class="btn btn-ghost btn-sm" data-action="open-result" data-id="${escapeHTML(item.id)}" data-rid="${escapeHTML(latest.id)}">${icon("eye")} Подробнее</button>
      </div>`;
    })
    .join("");

  const profileBlock = profileRows
    ? `<div class="card fade" style="margin-top:24px"><div class="card-content">
        <h2 style="font-size:15px;margin-bottom:6px">Ваш профиль</h2>
        <p class="small muted" style="margin-bottom:8px">Главное из последних результатов. Если тесты сходятся — хороший знак.</p>
        ${profileRows}
      </div></div>`
    : "";

  return `<section class="hero hero-banner fade">
      <div class="hero-copy">
        <h1>Какая профессия вам подойдёт?</h1>
        <p>Выберите категорию, а внутри неё — нужную методику. Ответы сохраняются в браузере.</p>
      </div>
      <img class="hero-art" src="picture.jpeg" alt="" width="1760" height="880" decoding="async" fetchpriority="high">
    </section>
    <div class="grid-cats">${categories.map((c) => renderCategoryCard(c, state)).join("")}</div>
    ${profileBlock}
    <div class="card" style="margin-top:24px">
      <div class="card-content">
        <h2 style="font-size:14px">С чего начать</h2>
        <p class="small muted" style="margin-top:8px">Начните с категории «Интересы и выбор профессии» — «Склонности» и «Профессиональный тип» шире всего. Потом уточните «Матрицей профессий» и «Типом мышления» из категории «Личность и мышление». Правильных ответов тут нет — отвечайте честно.</p>
      </div>
    </div>`;
}

export function renderCategory(category, state) {
  const items = category.tests.map(getTest).filter(Boolean);
  return `<div class="back-row no-print"><button class="btn btn-ghost btn-sm" data-action="home">${icon("arrow-left")} Все категории</button></div>
    <section class="cat-head" style="--cat:${category.color}">
      <span class="cat-icon" aria-hidden="true">${icon(category.icon)}</span>
      <div>
        <h1>${escapeHTML(category.title)}</h1>
        <p>${escapeHTML(category.brief)}</p>
      </div>
    </section>
    <div class="grid-cards">${items.map((item) => renderTestCard(item, state)).join("")}</div>`;
}
