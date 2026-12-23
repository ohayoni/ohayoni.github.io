import { getTest } from "../data/registry.js";
import { assetUrl, escapeHTML, formatDate, icon } from "../utils.js";

export function renderHistory(results, getLeadSummary) {
  if (!results.length) {
    return `<h1 style="font-size:22px;margin-bottom:14px">Результаты</h1>
      <div class="card card-secondary"><div class="empty empty-illustrated">
        <div class="empty-art" aria-hidden="true">
          <img src="${assetUrl("assets/owl-empty-results.webp")}" alt="" width="360" height="360" decoding="async">
        </div>
        <div class="empty-title">Пока нет сохранённых результатов</div>
        <p class="small muted empty-desc">Пройдите любую методику до конца — итог и рекомендации появятся здесь автоматически.</p>
        <div class="wrap" style="justify-content:center;margin-top:16px">
          <button class="btn btn-primary" data-action="open-test" data-id="interests">${icon("play")} Начать со склонностей</button>
          <button class="btn btn-outline" data-action="home">${icon("layout-grid")} Все категории</button>
        </div>
      </div></div>`;
  }

  const itemsHtml = results
    .map((record) => {
      const meta = getTest(record.testId);
      if (!meta) return "";
      const lead = getLeadSummary(meta, record);
      const badge = lead.level
        ? `<span class="badge badge-muted">${meta.kind === "workshop" || lead.value == null ? escapeHTML(lead.level) : `${lead.value} · ${escapeHTML(lead.level)}`}</span>`
        : "";
      return `<div class="hist-item">
        <div class="hi-icon" aria-hidden="true">${icon(meta.icon)}</div>
        <div class="hist-main">
          <div class="row-between">
            <div>
              <div class="hist-title">${escapeHTML(meta.title)}</div>
              <div class="hist-meta">${formatDate(record.date)}</div>
            </div>
            <div class="wrap" style="justify-content:flex-end">${badge}</div>
          </div>
          <div class="small" style="margin-top:8px">${escapeHTML(lead.name || "—")}</div>
          <div class="row" style="margin-top:12px">
            <button class="btn btn-outline btn-sm" data-action="open-result" data-id="${escapeHTML(record.testId)}" data-rid="${escapeHTML(record.id)}">${icon("eye")} Подробнее</button>
            <button class="btn btn-ghost btn-sm" data-action="delete-result" data-rid="${escapeHTML(record.id)}">${icon("trash-2")} Удалить</button>
          </div>
        </div>
      </div>`;
    })
    .join("");

  return `<div class="row-between" style="margin-bottom:18px">
      <h1 style="font-size:22px">Результаты</h1>
      <button class="btn btn-ghost btn-sm" data-action="clear-results">${icon("trash-2")} Очистить всё</button>
    </div>
    ${itemsHtml}`;
}
