import { countUnreadUpdates, getUpdate, updates } from "../data/updates.js";
import { escapeHTML, formatDate, icon } from "../utils.js";

function ctaAttrs(action) {
  if (!action) return "";
  if (action.type === "test") {
    return `data-action="open-test" data-id="${escapeHTML(action.id)}"`;
  }
  if (action.type === "category") {
    return `data-action="open-category" data-cat="${escapeHTML(action.id)}"`;
  }
  return `data-action="${escapeHTML(action.type)}"`;
}

function renderArticleView(article, seenSet) {
  const others = updates.filter((u) => u.id !== article.id).slice(0, 3);
  return `<div class="back-row no-print">
      <button class="btn btn-ghost btn-sm" data-action="open-updates">${icon("arrow-left")} Все обновления</button>
    </div>

    <article class="card fade update-article">
      <div class="card-content">
        <div class="update-meta-row">
          <span class="badge badge-primary">${escapeHTML(article.tag)}</span>
          <span class="tiny muted">${formatDate(article.date)} · ${escapeHTML(article.readTime)}</span>
        </div>

        <h1 class="update-article-title">${escapeHTML(article.title)}</h1>
        <p class="update-article-lead">${escapeHTML(article.summary)}</p>

        <div class="update-highlights-box">
          <div class="eyebrow">Главное</div>
          <ul class="update-highlights-list">
            ${article.highlights.map((h) => `<li>${escapeHTML(h)}</li>`).join("")}
          </ul>
        </div>

        <div class="update-article-body">
          ${article.body.map((p) => `<p>${escapeHTML(p)}</p>`).join("")}
        </div>

        <div class="update-article-actions no-print">
          ${
            article.cta
              ? `<button class="btn btn-primary" ${ctaAttrs(article.cta.action)}>${escapeHTML(article.cta.label)} ${icon("arrow-right")}</button>`
              : ""
          }
          <button class="btn btn-outline" data-action="open-updates">К списку</button>
        </div>
      </div>
    </article>

    ${
      others.length
        ? `<section class="bento-tile bento-tile--muted fade no-print" style="margin-top:16px">
            <h2 class="bento-h2">Ещё из обновлений</h2>
            <div class="next-steps-grid">
              ${others
                .map((u) => {
                  const unread = !seenSet.has(u.id);
                  return `<button class="next-step-card" data-action="open-update" data-update-id="${escapeHTML(u.id)}">
                    <span class="pr-icon" aria-hidden="true">${icon(u.icon)}</span>
                    <span class="next-step-main">
                      <span class="small" style="font-weight:600;display:block">${unread ? "● " : ""}${escapeHTML(u.title)}</span>
                      <span class="tiny muted">${formatDate(u.date)} · ${escapeHTML(u.tag)}</span>
                    </span>
                    ${icon("arrow-right")}
                  </button>`;
                })
                .join("")}
            </div>
          </section>`
        : ""
    }`;
}

export function renderUpdates(state, selectedId = null) {
  const seenSet = new Set(Array.isArray(state?.seenUpdates) ? state.seenUpdates : []);
  if (selectedId) {
    const article = getUpdate(selectedId);
    if (article) return renderArticleView(article, seenSet);
  }

  const unreadCount = countUnreadUpdates(state?.seenUpdates);

  const cardsHtml = updates
    .map((u, idx) => {
      const isUnread = !seenSet.has(u.id);
      const isFeatured = idx === 0;
      const spanClass = isFeatured ? "bento-span-12 bento-tile--accent" : "bento-span-6";
      return `<article class="bento-tile update-card ${spanClass}${isUnread ? " is-unread" : ""}">
        <div>
          <div class="update-meta-row">
            <span class="pr-icon" aria-hidden="true">${icon(u.icon)}</span>
            ${isUnread ? '<span class="badge badge-new">Новое</span>' : ""}
            <span class="badge badge-muted">${escapeHTML(u.tag)}</span>
            <span class="tiny muted">${formatDate(u.date)}</span>
          </div>

          <h2 class="update-card-title">
            <button type="button" class="update-title-btn" data-action="open-update" data-update-id="${escapeHTML(u.id)}">${escapeHTML(u.title)}</button>
          </h2>
          <p class="small muted update-card-summary">${escapeHTML(u.summary)}</p>

          ${
            isFeatured
              ? `<ul class="bento-list" style="margin-top:10px">
                  ${u.highlights.slice(0, 3).map((h) => `<li>${escapeHTML(h)}</li>`).join("")}
                </ul>`
              : ""
          }
        </div>

        <div class="update-card-foot no-print">
          ${
            u.cta
              ? `<button class="btn ${isFeatured ? "btn-primary" : "btn-outline"} btn-sm" ${ctaAttrs(u.cta.action)}>${escapeHTML(u.cta.label)}</button>`
              : ""
          }
          <button class="btn ${isFeatured ? "btn-outline" : "btn-ghost"} btn-sm" data-action="open-update" data-update-id="${escapeHTML(u.id)}">Читать ${icon("arrow-right")}</button>
        </div>
      </article>`;
    })
    .join("");

  return `<div class="back-row no-print">
      <button class="btn btn-ghost btn-sm" data-action="home">${icon("arrow-left")} На главную</button>
    </div>

    <div class="row-between page-head" style="flex-wrap:wrap;gap:10px">
      <div>
        <h1>Обновления и новинки</h1>
        <p class="small muted">Коротко о том, что нового появилось на сайте.</p>
      </div>
      ${
        unreadCount > 0
          ? `<button class="btn btn-outline btn-sm no-print" data-action="mark-updates-read">${icon("check")} Прочитано (${unreadCount})</button>`
          : `<span class="badge badge-success">Всё просмотрено</span>`
      }
    </div>

    <div class="bento fade">${cardsHtml}</div>

    <div class="bento-tile bento-tile--muted fade no-print" style="margin-top:14px">
      <div class="row-between" style="flex-wrap:wrap;gap:12px">
        <div>
          <div class="small" style="font-weight:600">Есть идея, чего не хватает?</div>
          <p class="tiny muted" style="margin:2px 0 0">Напишите Максиму — лучшие идеи попадают в следующие обновления.</p>
        </div>
        <a class="btn btn-outline btn-sm" href="https://t.me/M0HET4" target="_blank" rel="noopener noreferrer">${icon("message-circle")} Telegram @M0HET4</a>
      </div>
    </div>`;
}
