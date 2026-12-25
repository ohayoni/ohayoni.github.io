import { $, assetUrl, escapeHTML, icon, pct, pluralMethods } from "../utils.js";
import { categories, categoryOf } from "../data/categories.js";
import { registry } from "../data/registry.js";

let toastTimer = null;

export function showToast(message) {
  const node = $("#toast");
  if (!node) return;
  node.textContent = String(message);
  node.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove("show"), 3000);
}

export const renderToast = showToast;

export function confirmDialog(message, okText = "Подтвердить", destructive = false) {
  const dlg = $("#dlg");
  if (!dlg || typeof dlg.showModal !== "function") {
    return Promise.resolve(window.confirm(message));
  }
  const msg = $("#dlg-msg");
  const ok = $("#dlg-ok");
  if (msg) msg.textContent = message;
  if (ok) {
    ok.textContent = okText;
    ok.className = "btn " + (destructive ? "btn-destructive" : "btn-primary");
  }
  return new Promise((resolve) => {
    dlg.returnValue = "";
    dlg.addEventListener("close", () => resolve(dlg.returnValue === "ok"), {
      once: true,
    });
    dlg.showModal();
  });
}

export function renderProgress(value, max) {
  const percent = pct(value, max);
  return `<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}" aria-label="Прогресс"><div class="progress-bar" style="width:${percent}%"></div></div>`;
}

export function renderBackHead(test, extra = "") {
  const cat = categoryOf(test.id);
  const backAttr = cat
    ? `data-action="open-category" data-cat="${escapeHTML(cat.id)}"`
    : 'data-action="home"';
  const backLabel = cat ? "К категории" : "Все методики";
  return `<div class="back-row no-print"><button class="btn btn-ghost btn-sm" ${backAttr}>${icon("arrow-left")} ${backLabel}</button></div>
  <div class="test-head">
    <h1>${escapeHTML(test.title)}</h1>
    ${extra}
  </div>`;
}

export function renderHeader(
  route = { name: "home" },
  resultsCount = 0,
  theme = "light",
  unreadUpdatesCount = 0,
) {
  const activeCat =
    route.name === "category"
      ? route.cat || route.id || ""
      : route.name === "test" || route.name === "result"
        ? categoryOf(route.id)?.id || ""
        : "";

  const catLinks = categories
    .map((cat) => {
      const isActive = activeCat === cat.id;
      return `<button class="hdr-cat${isActive ? " active" : ""}" data-action="open-category" data-cat="${escapeHTML(cat.id)}"${isActive ? ' aria-current="page"' : ""}>${escapeHTML(cat.shortTitle || cat.title)}</button>`;
    })
    .join("");

  const isDark = theme === "dark";
  const themeLabel = isDark ? "Включить светлую тему" : "Включить тёмную тему";
  const themeIcon = isDark ? "sun" : "moon";
  const isHome = route.name === "home";
  const isProfile = route.name === "profile" || route.name === "compare" || route.name === "team";
  const isUpdates = route.name === "updates";
  const isHistory = route.name === "history";
  const isSettings = route.name === "settings";
  const showMobileSubnav = route.name !== "test";
  const updatesBadge = unreadUpdatesCount
    ? `<span class="nav-count nav-count-new" aria-hidden="true">${unreadUpdatesCount}</span>`
    : "";

  return `<header class="site-header no-print">
    <div class="container header-inner">
      <button class="brand${isHome ? " active" : ""}" data-action="home" aria-label="Профориентация — на главную"${isHome ? ' aria-current="page"' : ""}>
        <span class="brand-badge" aria-hidden="true">
          <img class="brand-mark" src="${assetUrl("favicon.png")}" alt="" width="28" height="28" decoding="async">
        </span>
        <span class="brand-name">Профориентация</span>
      </button>

      <nav class="header-cats" aria-label="Основная навигация">
        ${catLinks}
        <span class="hdr-sep" aria-hidden="true"></span>
        <button class="hdr-cat${isProfile ? " active" : ""}" data-action="open-profile" data-spotlight="nav-profile"${isProfile ? ' aria-current="page"' : ""}>Профиль</button>
        <button class="hdr-cat hdr-results${isUpdates ? " active" : ""}" data-action="open-updates" data-spotlight="nav-updates"${isUpdates ? ' aria-current="page"' : ""} aria-label="Обновления${unreadUpdatesCount ? ", новых " + unreadUpdatesCount : ""}">
          <span>Обновления</span>${updatesBadge}
        </button>
        <button class="hdr-cat hdr-results${isHistory ? " active" : ""}" data-action="history"${isHistory ? ' aria-current="page"' : ""} aria-label="Результаты${resultsCount ? ", сохранено " + resultsCount : ""}">
          <span>Результаты</span>${resultsCount ? `<span class="nav-count" aria-hidden="true">${resultsCount}</span>` : ""}
        </button>
      </nav>

      <div class="header-actions" role="group" aria-label="Настройки и тема">
        <button class="hdr-icon-btn" data-action="open-search" title="Поиск методик (Ctrl+K)" aria-label="Поиск методик" aria-keyshortcuts="Control+K Meta+K">
          ${icon("search")}
        </button>
        <button class="hdr-icon-btn" data-action="toggle-theme" title="${themeLabel}" aria-label="${themeLabel}">
          ${icon(themeIcon)}
        </button>
        <button class="hdr-icon-btn${isSettings ? " active" : ""}" data-action="settings"${isSettings ? ' aria-current="page"' : ""} title="Настройки" aria-label="Настройки">
          ${icon("settings")}
        </button>
      </div>
    </div>
    ${showMobileSubnav ? `<nav class="header-subnav" aria-label="Основная навигация"><div class="container header-subnav-inner">${catLinks}<button class="hdr-cat${isProfile ? " active" : ""}" data-action="open-profile" data-spotlight="nav-profile"${isProfile ? ' aria-current="page"' : ""}>Профиль</button><button class="hdr-cat hdr-results${isUpdates ? " active" : ""}" data-action="open-updates" data-spotlight="nav-updates"${isUpdates ? ' aria-current="page"' : ""} aria-label="Обновления${unreadUpdatesCount ? ", новых " + unreadUpdatesCount : ""}"><span>Обновления</span>${updatesBadge}</button><button class="hdr-cat hdr-results${isHistory ? " active" : ""}" data-action="history"${isHistory ? ' aria-current="page"' : ""} aria-label="Результаты${resultsCount ? ", сохранено " + resultsCount : ""}"><span>Результаты</span>${resultsCount ? `<span class="nav-count" aria-hidden="true">${resultsCount}</span>` : ""}</button></div></nav>` : ""}
  </header>`;
}

export function renderFooter() {
  const year = new Date().getFullYear();
  return `<footer class="footer no-print">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <button class="brand footer-brand-btn" data-action="home" aria-label="Профориентация — на главную">
            <span class="brand-badge" aria-hidden="true">
              <img class="brand-mark" src="${assetUrl("favicon.png")}" alt="" width="28" height="28" decoding="async">
            </span>
            <span class="brand-name">Профориентация</span>
          </button>
          <p class="footer-about">${pluralMethods(registry.length)} и практик, чтобы понять свои интересы, сильные стороны, стиль работы и проверить карьерные гипотезы.</p>
          <div class="footer-meta-pills">
            <span class="footer-pill">Бесплатно</span>
            <span class="footer-pill">Без регистрации</span>
          </div>
        </div>

        <nav class="footer-col" aria-label="Разделы сайта">
          <div class="footer-heading">Разделы</div>
          <ul class="footer-list">
            <li><button class="footer-link" data-action="home">Главная</button></li>
            <li><button class="footer-link" data-action="open-category" data-cat="interests">Интересы и профессии</button></li>
            <li><button class="footer-link" data-action="open-category" data-cat="personality">Личность и мышление</button></li>
            <li><button class="footer-link" data-action="open-category" data-cat="practice">Практики и эксперименты</button></li>
          </ul>
        </nav>

        <nav class="footer-col" aria-label="Популярные методики">
          <div class="footer-heading">Популярное</div>
          <ul class="footer-list">
            <li><button class="footer-link" data-action="open-test" data-id="interests">Профессиональные склонности</button></li>
            <li><button class="footer-link" data-action="open-test" data-id="holland">Профессиональный тип</button></li>
            <li><button class="footer-link" data-action="open-test" data-id="matrix">Матрица профессий</button></li>
            <li><button class="footer-link" data-action="open-test" data-id="biotime">Тест на биовремя</button></li>
          </ul>
        </nav>

        <nav class="footer-col" aria-label="Сервис и информация">
          <div class="footer-heading">Сервис</div>
          <ul class="footer-list">
            <li><button class="footer-link" data-action="open-updates">Обновления и новинки</button></li>
            <li><button class="footer-link" data-action="open-profile">Мой сводный профиль</button></li>
            <li><button class="footer-link" data-action="open-compare">Сравнить с другом</button></li>
            <li><button class="footer-link" data-action="open-team">Кабинет команды</button></li>
            <li><button class="footer-link" data-action="history">Мои результаты</button></li>
            <li><button class="footer-link" data-action="settings">Настройки и экспорт</button></li>
            <li><button class="footer-link" data-action="open-about">О проекте и контакты</button></li>
          </ul>
        </nav>
      </div>

      <div class="footer-bottom">
        <div class="footer-copy">
          <span>© ${year} Профориентация</span>
          <span class="footer-sep" aria-hidden="true">·</span>
          <span>Максим, разработчик (<a href="https://t.me/M0HET4" target="_blank" rel="noopener noreferrer">t.me/M0HET4</a>)</span>
          <span class="footer-sep" aria-hidden="true">·</span>
          <span>Результаты — ориентир, а не приговор</span>
        </div>
        <button class="footer-top-btn" data-action="scroll-top" aria-label="Прокрутить наверх">
          <span>Наверх</span>${icon("chevron-up")}
        </button>
      </div>
    </div>
  </footer>`;
}

export function renderStorageBanner() {
  return `<div class="banner no-print" role="alert"><span aria-hidden="true">${icon("triangle-alert")}</span><span>Браузер не даёт сохранять данные (возможно, приватный режим). Ответы пропадут при закрытии вкладки — сделайте экспорт в настройках.</span></div>`;
}

export function renderShell(
  content,
  {
    route = { name: "home" },
    resultsCount = 0,
    storageOk = true,
    theme = "light",
    unreadUpdatesCount = 0,
  } = {},
) {
  const banner = storageOk ? "" : renderStorageBanner();
  return `${renderHeader(route, resultsCount, theme, unreadUpdatesCount)}<main id="main" tabindex="-1"><div class="container">${banner}${content}</div></main>${renderFooter()}`;
}
