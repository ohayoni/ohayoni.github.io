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
    <span class="cat-visual" aria-hidden="true">
      <img class="cat-img" src="${escapeHTML(category.cardImage)}" alt="" width="360" height="360" loading="lazy" decoding="async">
      ${newCount ? `<span class="badge badge-new cat-visual-badge">${newCount > 1 ? "Новинки" : "Новинка"}</span>` : ""}
    </span>
    <span class="cat-main">
      <span class="cat-head-row">
        <span class="cat-title">${escapeHTML(category.title)}</span>
        <span class="cat-arrow" aria-hidden="true">${icon("chevron-right")}</span>
      </span>
      <span class="cat-desc">${escapeHTML(category.brief)}</span>
      <span class="cat-foot">
        <span class="cat-count">${pluralMethods(items.length)} · пройдено ${done}</span>
        ${newCount ? `<span class="badge badge-new cat-foot-badge">${newCount > 1 ? "Новинки" : "Новинка"}</span>` : ""}
        <span class="cat-bar" aria-hidden="true"><i style="width:${percent}%"></i></span>
      </span>
    </span>
  </button>`;
}

function renderTestCard(item, state, options = {}) {
  const input = getTestInput(state, item);
  const doneSteps = answeredCount(item, input);
  const total = totalSteps(item);
  const complete = isComplete(item, state);
  const latest = latestResult(state, item.id);
  const inProgress = doneSteps > 0;
  const hasArt = Boolean(item.image);
  const isWide = Boolean(hasArt && options.wide);
  const primaryAction = complete ? "open-result" : "open-test";

  const statusBadge = complete
    ? '<span class="badge badge-success">пройден</span>'
    : inProgress
      ? '<span class="badge badge-warning">в процессе</span>'
      : "";

  const tagBadge = item.isNew
    ? '<span class="badge badge-new">Новинка</span>'
    : item.badge
      ? `<span class="badge">${escapeHTML(item.badge)}</span>`
      : "";

  const badgesHtml = `${tagBadge}${statusBadge}`;

  const actions = complete
    ? `<button class="btn btn-outline btn-sm" data-action="open-result" data-id="${escapeHTML(item.id)}">${icon("eye")} Результат</button>
       <button class="btn btn-ghost btn-sm tc-restart" data-action="restart" data-id="${escapeHTML(item.id)}" title="Пройти снова" aria-label="Пройти снова">${icon("rotate-ccw")}<span class="tc-restart-label">Снова</span></button>`
    : inProgress
      ? `<button class="btn btn-primary btn-sm tc-cta" data-action="open-test" data-id="${escapeHTML(item.id)}"><span>Продолжить</span>${icon("arrow-right")}</button>`
      : `<button class="btn btn-primary btn-sm tc-cta" data-action="open-test" data-id="${escapeHTML(item.id)}"><span>Начать</span>${icon("arrow-right")}</button>`;

  const footMeta =
    inProgress && !complete
      ? `<span class="tiny muted mono tc-foot-meta">${doneSteps} из ${total}</span>`
      : latest
        ? `<span class="tiny muted tc-foot-meta">${formatDate(latest.date)}</span>`
        : "";

  if (hasArt) {
    return `<article class="card test-card fade has-art${isWide ? " tc-wide" : ""}${item.isNew ? " is-new" : ""}${complete ? " is-done" : ""}">
      <img class="tc-cover" src="${escapeHTML(item.image)}" alt="" width="960" height="640" loading="lazy" decoding="async">
      <div class="tc-scrim" aria-hidden="true"></div>
      <div class="tc-overlay">
        <div class="tc-top-row">
          <span class="tc-meta-pill">${escapeHTML(item.meta)}</span>
          ${badgesHtml ? `<span class="tc-badges">${badgesHtml}</span>` : ""}
        </div>
        <div class="tc-overlay-body">
          <h3><button type="button" class="tc-title-link" data-action="${primaryAction}" data-id="${escapeHTML(item.id)}">${escapeHTML(item.title)}</button></h3>
          <p class="tc-body">${escapeHTML(item.brief)}</p>
          ${inProgress && !complete ? `<div class="tc-progress">${renderProgress(doneSteps, total)}</div>` : ""}
          <div class="tc-foot">
            <div class="tc-actions">${actions}</div>
            ${footMeta}
          </div>
        </div>
      </div>
    </article>`;
  }

  return `<article class="card test-card fade${item.isNew ? " is-new" : ""}${complete ? " is-done" : ""}">
    <div class="tc-head">
      <div class="tc-icon" aria-hidden="true">${icon(item.icon)}</div>
      ${badgesHtml ? `<span class="tc-badges">${badgesHtml}</span>` : ""}
    </div>
    <div class="tc-main">
      <div class="tc-title-block">
        <h3><button type="button" class="tc-title-link" data-action="${primaryAction}" data-id="${escapeHTML(item.id)}">${escapeHTML(item.title)}</button></h3>
        <div class="tc-meta">${escapeHTML(item.meta)}</div>
      </div>
      <div class="tc-body">${escapeHTML(item.brief)}</div>
      ${inProgress && !complete ? `<div class="tc-progress">${renderProgress(doneSteps, total)}</div>` : ""}
      <div class="tc-foot">
        <div class="tc-actions">${actions}</div>
        ${footMeta}
      </div>
    </div>
  </article>`;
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
    <section class="card guide-card fade" style="margin-top:24px" aria-labelledby="guide-title">
      <div class="guide-visual" aria-hidden="true">
        <img class="guide-img" src="assets/owl-guide.webp" alt="" width="360" height="360" loading="lazy" decoding="async">
      </div>
      <div class="guide-body">
        <h2 id="guide-title">С чего начать</h2>
        <p class="small muted">Начните с интересов и склонностей — они дают самую широкую картину. Затем уточните выбор «Матрицей профессий» и «Типом мышления». Правильных ответов нет — отвечайте честно.</p>
        <div class="guide-links">
          <button class="guide-chip" data-action="open-test" data-id="interests"><span>1. Склонности</span>${icon("arrow-right")}</button>
          <button class="guide-chip" data-action="open-test" data-id="holland"><span>2. Профессиональный тип</span>${icon("arrow-right")}</button>
          <button class="guide-chip" data-action="open-test" data-id="matrix"><span>3. Матрица профессий</span>${icon("arrow-right")}</button>
          <button class="guide-chip" data-action="open-test" data-id="thinking"><span>4. Тип мышления</span>${icon("arrow-right")}</button>
        </div>
      </div>
    </section>`;
}

export function renderCategory(category, state) {
  const items = category.tests.map(getTest).filter(Boolean);
  const done = items.filter((item) => isComplete(item, state)).length;
  const percent = items.length ? Math.round((done / items.length) * 100) : 0;
  const allVisual = items.length > 0 && items.every((item) => Boolean(item.image));
  const leadWide = allVisual && items.length % 2 === 1;

  return `<div class="back-row no-print"><button class="btn btn-ghost btn-sm" data-action="home">${icon("arrow-left")} Все категории</button></div>
    <section class="hero-banner cat-hero fade" style="--cat:${category.color}">
      <div class="hero-copy cat-hero-copy">
        <div class="cat-hero-meta">
          <span>${pluralMethods(items.length)}</span>
          <span aria-hidden="true">·</span>
          <span>пройдено ${done} из ${items.length}</span>
        </div>
        <h1>${escapeHTML(category.title)}</h1>
        <p>${escapeHTML(category.brief)}</p>
        <div class="cat-hero-progress" aria-hidden="true"><i style="width:${percent}%"></i></div>
      </div>
      <img class="hero-art cat-hero-art" src="${escapeHTML(category.heroImage)}" alt="" width="1600" height="900" decoding="async" fetchpriority="high">
    </section>
    <div class="grid-cards${allVisual ? " is-visual-grid" : ""}">${items
      .map((item, idx) => renderTestCard(item, state, { wide: leadWide && idx === 0 }))
      .join("")}</div>`;
}
