import { $, escapeHTML, icon, pct } from "../utils.js";
import { categoryOf } from "../data/categories.js";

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

export function renderHeader(route = { name: "home" }, resultsCount = 0) {
  const current = (name) => (route.name === name ? ' aria-current="page"' : "");
  const active = (name) => (route.name === name ? "active" : "");
  const navBtn = (action, ico, label, count = "") =>
    `<button class="nav-link ${active(action)}" data-action="${action}"${current(action)} title="${label}" aria-label="${label}${count ? ", " + count : ""}">${icon(ico)}<span class="nav-label">${label}</span>${count ? `<span class="nav-count" aria-hidden="true">${count}</span>` : ""}</button>`;

  return `<header class="site-header no-print">
    <div class="container header-inner">
      <button class="brand" data-action="home" aria-label="Профориентация — на главную">
        <span class="brand-mark" aria-hidden="true">П</span><span>Профориентация</span>
      </button>
      <nav class="nav" aria-label="Основная навигация">
        ${navBtn("history", "clipboard-list", "Результаты", resultsCount ? String(resultsCount) : "")}
        ${navBtn("settings", "settings", "Настройки")}
      </nav>
    </div>
  </header>`;
}

export function renderFooter() {
  return `<footer class="footer"><div class="container">
    <span>Ответы и результаты хранятся локально в браузере. Обезличенная статистика посещений собирается аналитикой, если она подключена.</span>
    <span>Результаты — ориентир, а не приговор</span>
  </div></footer>`;
}

export function renderStorageBanner() {
  return `<div class="banner no-print" role="alert"><span aria-hidden="true">${icon("triangle-alert")}</span><span>Браузер не даёт сохранять данные (возможно, приватный режим). Ответы пропадут при закрытии вкладки — сделайте экспорт в настройках.</span></div>`;
}

export function renderShell(
  content,
  { route = { name: "home" }, resultsCount = 0, storageOk = true } = {},
) {
  const banner = storageOk ? "" : renderStorageBanner();
  return `${renderHeader(route, resultsCount)}<main id="main" tabindex="-1"><div class="container">${banner}${content}</div></main>${renderFooter()}`;
}
