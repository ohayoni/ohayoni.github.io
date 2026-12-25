import { categories } from "../data/categories.js";
import { homeNews } from "../data/news.js";
import { getTest, registry } from "../data/registry.js";
import { answeredCount, getTestInput, isComplete, totalSteps } from "../state.js";
import { assetUrl, escapeHTML, formatDate, icon, pct, pluralMethods } from "../utils.js";
import { renderProgress } from "./shell.js";

const NEWS_INTERVAL = 7000;
let newsTimer = null;
let newsShow = null;
let newsCleanup = null;

export const TRACKS = [
  {
    id: "quick",
    title: "Быстрый старт",
    time: "~15 мин",
    desc: "Широкая картина интересов, профтипа, мышления и современных ролей.",
    tests: ["interests", "holland", "matrix", "thinking"],
  },
  {
    id: "switch",
    title: "Смена профессии",
    time: "~22 мин",
    desc: "Отсейте красные флаги, проверьте мотивы, кейсы и соберите план на 7 дней.",
    tests: ["motives", "anti-career", "day-cases", "golden-zone", "career-sprint"],
  },
  {
    id: "burnout",
    title: "Почему я устаю",
    time: "~20 мин",
    desc: "Хронотип, реакции на стресс, критику, конфликты и главные источники выгорания.",
    tests: ["biotime", "coping-norman", "criticism", "thomas", "leonhard"],
  },
  {
    id: "school",
    title: "Выбор после школы",
    time: "~18 мин",
    desc: "Склонности, профтип, мышление, темперамент и подбор направлений обучения.",
    tests: ["interests", "holland", "thinking", "temperament", "matrix"],
  },
];

export function stopHeroNews() {
  clearTimeout(newsTimer);
  newsTimer = null;
  newsShow = null;
  if (newsCleanup) newsCleanup();
  newsCleanup = null;
}

export function setHeroNews(index) {
  if (newsShow) newsShow(index);
}

export function mountHeroNews() {
  stopHeroNews();
  const root = document.querySelector("[data-news-rotator]");
  if (!root) return;
  const slides = [...root.querySelectorAll(".hero-news-item")];
  const dots = [...root.querySelectorAll(".hero-news-dot")];
  if (slides.length < 2) return;

  let index = 0;
  let paused = false;
  const show = (next) => {
    index = ((next % slides.length) + slides.length) % slides.length;
    slides.forEach((el, i) => el.classList.toggle("is-active", i === index));
    dots.forEach((el, i) => {
      el.classList.toggle("is-active", i === index);
      el.setAttribute("aria-selected", String(i === index));
    });
  };
  const reducedMotion = Boolean(
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  const schedule = () => {
    clearTimeout(newsTimer);
    newsTimer = reducedMotion || paused ? null : setTimeout(tick, NEWS_INTERVAL);
  };
  const tick = () => {
    newsTimer = null;
    if (paused) return;
    show(index + 1);
    schedule();
  };
  newsShow = (next) => {
    show(next);
    schedule();
  };
  show(0);

  if (reducedMotion) return;
  const pause = () => {
    paused = true;
    clearTimeout(newsTimer);
    newsTimer = null;
  };
  const resume = () => {
    if (!paused) return;
    paused = false;
    schedule();
  };
  const onVisibility = () => {
    if (document.hidden) pause();
    else if (!root.matches(":hover")) resume();
  };

  if (document.hidden) paused = true;
  document.addEventListener("visibilitychange", onVisibility);
  root.addEventListener("pointerenter", pause);
  root.addEventListener("pointerleave", resume);
  root.addEventListener("focusin", pause);
  root.addEventListener("focusout", (e) => {
    if (!root.contains(e.relatedTarget)) resume();
  });
  newsCleanup = () => document.removeEventListener("visibilitychange", onVisibility);
  schedule();
}

function renderHeroNews() {
  const slides = homeNews
    .map((item, i) => {
      const attrs =
        item.action.type === "test"
          ? `data-action="open-test" data-id="${escapeHTML(item.action.id)}"`
          : item.action.type === "category"
            ? `data-action="open-category" data-cat="${escapeHTML(item.action.id)}"`
            : `data-action="${escapeHTML(item.action.type)}"`;
      return `<button type="button" class="hero-news-item${i === 0 ? " is-active" : ""}" ${attrs}>
        <span class="hero-news-kind">${escapeHTML(item.kind)}</span>
        <span class="hero-news-title">${escapeHTML(item.title)}</span>
        <span class="hero-news-text">${escapeHTML(item.text)}</span>
        <span class="hero-news-cta">${escapeHTML(item.cta)}${icon("arrow-right")}</span>
      </button>`;
    })
    .join("");
  const dots = homeNews
    .map(
      (item, i) => `<button type="button" class="hero-news-dot${i === 0 ? " is-active" : ""}" data-action="news-goto" data-index="${i}" role="tab" aria-selected="${i === 0}" aria-label="Новость ${i + 1} из ${homeNews.length}" title="${escapeHTML(item.title)}"></button>`,
    )
    .join("");
  return `<div class="hero-news" data-news-rotator role="group" aria-roledescription="карусель" aria-label="Новости и подсказки">
    <div class="hero-news-slides">${slides}</div>
    <div class="hero-news-nav" role="tablist" aria-label="Выбор новости">${dots}</div>
  </div>`;
}

function latestResult(state, testId) {
  return state.results.find((item) => item.testId === testId) || null;
}

function renderInProgressBlock(state) {
  const unfinished = registry
    .map((item) => {
      const input = getTestInput(state, item);
      const done = answeredCount(item, input);
      const total = totalSteps(item);
      if (done > 0 && !isComplete(item, state)) {
        return { item, done, total };
      }
      return null;
    })
    .filter(Boolean);

  if (!unfinished.length) return "";

  return `<section class="card continue-card fade" style="margin-bottom:20px" aria-label="Незавершённые тесты">
    <div class="card-content">
      <div class="row-between" style="margin-bottom:10px">
        <h2 style="font-size:15px">Продолжить прохождение</h2>
        <span class="badge badge-warning">${unfinished.length} в процессе</span>
      </div>
      <div class="stack">
        ${unfinished
          .map(
            ({ item, done, total }) => `<div class="continue-row">
              <span class="pr-icon" aria-hidden="true">${icon(item.icon)}</span>
              <div class="pr-main">
                <div class="small" style="font-weight:600">${escapeHTML(item.title)}</div>
                <div class="row" style="gap:8px;margin-top:4px">
                  <div style="flex:1;max-width:200px">${renderProgress(done, total)}</div>
                  <span class="tiny muted mono">${done} / ${total} (${pct(done, total)}%)</span>
                </div>
              </div>
              <button class="btn btn-primary btn-sm" data-action="open-test" data-id="${escapeHTML(item.id)}">Продолжить ${icon("arrow-right")}</button>
            </div>`,
          )
          .join("")}
      </div>
    </div>
  </section>`;
}

function renderTracksBlock(state, activeTrackId = "quick") {
  const active = TRACKS.find((t) => t.id === activeTrackId) || TRACKS[0];
  const trackItems = active.tests.map(getTest).filter(Boolean);
  const doneCount = trackItems.filter((t) => isComplete(t, state) || latestResult(state, t.id)).length;
  const nextTest = trackItems.find((t) => !isComplete(t, state) && !latestResult(state, t.id)) || trackItems[0];

  const tabs = TRACKS.map((tr) => {
    const isSel = tr.id === active.id;
    return `<button type="button" class="track-tab${isSel ? " is-active" : ""}" data-action="select-track" data-track="${escapeHTML(tr.id)}" aria-pressed="${isSel}">
      <span>${escapeHTML(tr.title)}</span>
      <span class="tiny muted">${escapeHTML(tr.time)}</span>
    </button>`;
  }).join("");

  const stepsHtml = trackItems
    .map((item, idx) => {
      const done = Boolean(isComplete(item, state) || latestResult(state, item.id));
      return `<button class="guide-chip${done ? " is-done" : ""}" data-action="${done ? "open-result" : "open-test"}" data-id="${escapeHTML(item.id)}">
        <span>${done ? "✓ " : `${idx + 1}. `}${escapeHTML(item.title)}</span>
        ${icon("arrow-right")}
      </button>`;
    })
    .join("");

  return `<section class="card guide-card card-secondary fade" style="margin-top:24px" data-spotlight="home-tracks" aria-labelledby="guide-title">
    <div class="guide-inner">
      <div class="guide-visual" aria-hidden="true">
        <img class="guide-img" src="${assetUrl("assets/owl-guide.webp")}" alt="" width="360" height="360" loading="lazy" decoding="async">
      </div>
      <div class="guide-body">
        <div class="row-between" style="flex-wrap:wrap;gap:8px">
          <h2 id="guide-title">Готовые маршруты под вашу задачу</h2>
          <span class="badge">${doneCount} из ${trackItems.length} · ${escapeHTML(active.time)}</span>
        </div>
        <div class="track-tabs" role="tablist" aria-label="Сценарии профориентации">${tabs}</div>
        <p class="small muted" style="margin-top:10px">${escapeHTML(active.desc)}</p>
        <div class="guide-links">${stepsHtml}</div>
        ${nextTest ? `<div style="margin-top:14px"><button class="btn btn-primary btn-sm" data-action="open-test" data-id="${escapeHTML(nextTest.id)}">${doneCount > 0 && doneCount < trackItems.length ? "Продолжить маршрут" : "Начать маршрут"}: ${escapeHTML(nextTest.title)} ${icon("arrow-right")}</button></div>` : ""}
      </div>
    </div>
  </section>`;
}

function renderCategoryCard(category, state) {
  const items = category.tests.map(getTest).filter(Boolean);
  const done = items.filter((item) => isComplete(item, state)).length;
  const newCount = items.filter((item) => item.isNew).length;
  const percent = items.length ? Math.round((done / items.length) * 100) : 0;

  return `<button class="cat-card fade" style="--cat:${category.color}" data-action="open-category" data-cat="${escapeHTML(category.id)}" aria-label="${escapeHTML(category.title)}: ${pluralMethods(items.length)}, пройдено ${done}">
    <span class="cat-inner">
      <span class="cat-media" aria-hidden="true">
        <img class="cat-img" src="${escapeHTML(assetUrl(category.cardImage))}" alt="" width="360" height="360" loading="lazy" decoding="async">
      </span>
      <span class="cat-scrim" aria-hidden="true"></span>
      ${newCount ? `<span class="badge badge-new cat-visual-badge">${newCount > 1 ? "Новинки" : "Новинка"}</span>` : ""}
      <span class="cat-content">
        <span class="cat-title">${escapeHTML(category.title)}</span>
        <span class="cat-desc">${escapeHTML(category.brief)}</span>
        <span class="cat-foot">
          <span class="cat-stats" aria-hidden="true">
            <span class="cat-stat" title="${pluralMethods(items.length)}">${icon("layout-grid")}<span>${items.length}</span></span>
            <span class="cat-stat" title="Пройдено ${done}">${icon("circle-check")}<span>${done}</span></span>
          </span>
          <span class="cat-cta" aria-hidden="true"><span>Открыть</span>${icon("arrow-right")}</span>
        </span>
      </span>
      ${done > 0 ? `<span class="cat-bar" aria-hidden="true"><i style="width:${percent}%"></i></span>` : ""}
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
  const isWide = Boolean(options.wide);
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
        : item.duration
          ? `<span class="tiny muted tc-foot-meta">${escapeHTML(item.duration)}</span>`
          : "";

  const visual = hasArt
    ? `<img class="tc-cover" src="${escapeHTML(assetUrl(item.image))}" alt="" width="${isWide ? 1280 : 960}" height="${isWide ? 720 : 640}" loading="lazy" decoding="async">`
    : `<div class="tc-art-stage" aria-hidden="true">${icon(item.icon, "tc-art-ico")}</div>`;

  const metaLine = item.duration ? `${item.duration} · ${item.meta}` : item.meta;

  return `<article class="card test-card fade has-art${hasArt ? "" : " has-icon-art"}${isWide ? " tc-wide" : ""}${item.isNew ? " is-new" : ""}${complete ? " is-done" : ""}">
    <div class="tc-inner">
      ${visual}
      <div class="tc-overlay">
        <div class="tc-top-row">
          <span class="tc-meta-pill" title="${escapeHTML(metaLine)}">${escapeHTML(metaLine)}</span>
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
    </div>
  </article>`;
}

export function renderHome(state, getLeadName, activeTrackId = "quick") {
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
    .filter(Boolean);

  const profileBlock = profileRows.length
    ? `<div class="card card-secondary fade" style="margin-top:24px"><div class="card-content">
        <div class="row-between" style="flex-wrap:wrap;gap:8px;margin-bottom:8px">
          <div>
            <h2 style="font-size:15px;margin-bottom:2px">Ваш профиль</h2>
            <p class="small muted">Главное из последних результатов. Откройте сводный профиль для синтеза, ИИ-промпта и «Инструкции ко мне».</p>
          </div>
          <div class="wrap">
            <button class="btn btn-primary btn-sm" data-action="open-profile">${icon("sparkles")} Сводный профиль</button>
            <button class="btn btn-outline btn-sm" data-action="open-compare">${icon("handshake")} Сравнить</button>
          </div>
        </div>
        ${profileRows.slice(0, 6).join("")}
        ${profileRows.length > 6 ? `<div style="margin-top:10px"><button class="btn btn-ghost btn-sm" data-action="open-profile">Показать все (${profileRows.length}) ${icon("arrow-right")}</button></div>` : ""}
      </div></div>`
    : "";

  return `<section class="hero hero-banner fade">
      <div class="hero-inner">
        <div class="hero-copy">
          <h1>Какая профессия вам подойдёт?</h1>
          <p>Выберите категорию или готовый маршрут. Все методики бесплатны, без регистрации и сохраняются локально в браузере.</p>
          ${renderHeroNews()}
        </div>
        <img class="hero-art" src="${assetUrl("picture.jpeg")}" alt="" width="1760" height="880" decoding="async" fetchpriority="high">
      </div>
    </section>
    ${renderInProgressBlock(state)}
    <div class="grid-cats">${categories.map((c) => renderCategoryCard(c, state)).join("")}</div>
    ${profileBlock}
    ${renderTracksBlock(state, activeTrackId)}`;
}

export function renderCategory(category, state) {
  const items = category.tests.map(getTest).filter(Boolean);
  const done = items.filter((item) => isComplete(item, state)).length;
  const percent = items.length ? Math.round((done / items.length) * 100) : 0;
  const leadWide = items.length % 2 === 1;

  return `<div class="back-row no-print"><button class="btn btn-ghost btn-sm" data-action="home">${icon("arrow-left")} Все категории</button></div>
    <section class="hero-banner cat-hero fade" style="--cat:${category.color}">
      <div class="hero-inner cat-hero-inner">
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
        <img class="hero-art cat-hero-art" src="${escapeHTML(assetUrl(category.heroImage))}" alt="" width="1600" height="900" decoding="async" fetchpriority="high">
      </div>
    </section>
    <div class="grid-cards is-visual-grid">${items
      .map((item, idx) => renderTestCard(item, state, { wide: leadWide && idx === 0 }))
      .join("")}</div>`;
}
