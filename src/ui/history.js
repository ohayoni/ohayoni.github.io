import { getTest } from "../data/registry.js";
import { assetUrl, escapeHTML, formatDate, icon } from "../utils.js";

function renderDiffPanel(diff) {
  if (!diff) return "";
  const rows = (diff.scales || [])
    .map((s) => {
      const sign = s.delta > 0 ? "+" : "";
      const cls = s.delta > 0 ? "badge-success" : s.delta < 0 ? "badge-warning" : "badge-muted";
      return `<div class="diff-row">
        <span class="small">${escapeHTML(s.name)}</span>
        <span class="diff-vals mono small">
          <span class="muted">${s.prev}</span>
          <span aria-hidden="true">→</span>
          <b>${s.curr}</b>
          <span class="badge ${cls}">${sign}${s.delta}</span>
        </span>
      </div>`;
    })
    .join("");

  return `<div class="card fade" style="margin-bottom:18px;border-color:var(--primary)">
    <div class="card-header row-between" style="flex-wrap:wrap;gap:8px">
      <div>
        <div class="card-title">Динамика: ${escapeHTML(diff.title)}</div>
        <div class="card-desc">Было (${formatDate(diff.prevDate)}) → Стало (${formatDate(diff.currDate)})</div>
      </div>
      <button class="btn btn-ghost btn-sm" data-action="close-diff">${icon("x")} Скрыть</button>
    </div>
    <div class="card-content">
      <div class="small" style="margin-bottom:12px"><b>Главный вывод:</b> ${escapeHTML(diff.prevLead || "—")} → <b>${escapeHTML(diff.currLead || "—")}</b></div>
      ${rows || '<p class="small muted">Для этой методики нет числовых шкал для сравнения.</p>'}
    </div>
  </div>`;
}

export function renderHistory(results, getLeadSummary, activeDiff = null) {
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

  // Группируем по testId, чтобы знать, для каких записей есть более ранняя версия для сравнения
  const byTest = {};
  results.forEach((r) => {
    if (!byTest[r.testId]) byTest[r.testId] = [];
    byTest[r.testId].push(r);
  });

  let diffSpotlightAdded = false;
  const itemsHtml = results
    .map((record) => {
      const meta = getTest(record.testId);
      if (!meta) return "";
      const lead = getLeadSummary(meta, record);
      const badge = lead.level
        ? `<span class="badge badge-muted">${meta.kind === "workshop" || lead.value == null ? escapeHTML(lead.level) : `${lead.value} · ${escapeHTML(lead.level)}`}</span>`
        : "";
      const sameList = byTest[record.testId] || [];
      const posInSame = sameList.indexOf(record);
      const prevRecord = posInSame >= 0 && posInSame + 1 < sameList.length ? sameList[posInSame + 1] : null;
      const spotlightAttr = prevRecord && !diffSpotlightAdded ? ' data-spotlight="history-diff"' : "";
      if (prevRecord && !diffSpotlightAdded) diffSpotlightAdded = true;
      const compareBtn = prevRecord
        ? `<button class="btn btn-outline btn-sm" data-action="compare-history"${spotlightAttr} data-id="${escapeHTML(record.testId)}" data-rid="${escapeHTML(record.id)}" data-prev-rid="${escapeHTML(prevRecord.id)}">Было → Стало</button>`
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
          <div class="row no-print" style="margin-top:12px;flex-wrap:wrap">
            <button class="btn btn-outline btn-sm" data-action="open-result" data-id="${escapeHTML(record.testId)}" data-rid="${escapeHTML(record.id)}">${icon("eye")} Подробнее</button>
            ${compareBtn}
            <button class="btn btn-ghost btn-sm" data-action="delete-result" data-rid="${escapeHTML(record.id)}">${icon("trash-2")} Удалить</button>
          </div>
        </div>
      </div>`;
    })
    .join("");

  return `<div class="row-between" style="margin-bottom:18px;flex-wrap:wrap;gap:10px">
      <h1 style="font-size:22px">Результаты</h1>
      <div class="wrap no-print">
        <button class="btn btn-primary btn-sm" data-action="open-profile">${icon("sparkles")} Сводный профиль</button>
        <button class="btn btn-outline btn-sm" data-action="print-dossier">${icon("download")} PDF / Печать</button>
        <button class="btn btn-ghost btn-sm" data-action="clear-results">${icon("trash-2")} Очистить всё</button>
      </div>
    </div>
    ${renderDiffPanel(activeDiff)}
    ${itemsHtml}`;
}
