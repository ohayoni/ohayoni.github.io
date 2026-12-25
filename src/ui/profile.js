import { registry } from "../data/registry.js";
import {
  buildAiPrompt,
  buildProfileSynthesis,
} from "../core/profile-engine.js";
import { escapeHTML, formatDate, icon, pct } from "../utils.js";
import { renderProgress } from "./shell.js";

export function renderProfile(state, getLeadName) {
  const synth = buildProfileSynthesis(state);
  const hasAny = synth.completedCount > 0;

  if (!hasAny) {
    return `<div class="back-row no-print"><button class="btn btn-ghost btn-sm" data-action="home">${icon("arrow-left")} На главную</button></div>
      <div class="page-head">
        <h1>Мой сводный профиль</h1>
        <p class="small muted">Пройдите 2–3 теста — результаты соберутся здесь.</p>
      </div>

      <div class="bento fade">
        <div class="bento-tile bento-span-7">
          <div>
            <h2 class="bento-h2">С чего начать</h2>
            <p class="small muted" style="margin-top:6px">Начните со склонностей или выберите маршрут на главной.</p>
          </div>
          <div class="wrap">
            <button class="btn btn-primary" data-action="open-test" data-id="interests">${icon("play")} Пройти первый тест</button>
            <button class="btn btn-outline" data-action="home">Выбрать маршрут</button>
          </div>
        </div>

        <div class="bento-tile bento-tile--muted bento-span-5">
          <div class="eyebrow">Что здесь появится</div>
          <ul class="bento-check-list">
            <li>Опоры, среда и что мешает</li>
            <li>Инструкция ко мне для команды</li>
            <li>Вопросы на собеседование</li>
            <li>Промпт для ИИ-разбора</li>
          </ul>
        </div>
      </div>`;
  }

  const aiPrompt = buildAiPrompt(state);
  const percent = pct(synth.completedCount, synth.totalCount);

  const summaryRows = registry
    .map((meta) => {
      const rec = synth.latest[meta.id];
      if (!rec) return "";
      const leadName =
        meta.kind === "reflection"
          ? ((rec.answers && rec.answers.text) || (state.notes && state.notes[meta.id]) || "").slice(0, 90)
          : getLeadName(meta, rec);
      if (!leadName) return "";
      return `<button type="button" class="bento-mini-row" data-action="open-result" data-id="${escapeHTML(meta.id)}" data-rid="${escapeHTML(rec.id)}">
        <span class="pr-icon" aria-hidden="true">${icon(meta.icon)}</span>
        <span class="bento-mini-main">
          <span class="tiny muted">${escapeHTML(meta.title)} · ${formatDate(rec.date)}</span>
          <span class="small" style="font-weight:600;display:block">${escapeHTML(leadName)}</span>
        </span>
        ${icon("arrow-right")}
      </button>`;
    })
    .filter(Boolean);

  const visibleSummary = summaryRows.slice(0, 6).join("");
  const extraSummary = summaryRows.slice(6).join("");

  const contradictionsHtml = synth.contradictions.length
    ? `<div class="bento-tile bento-span-12">
        <div>
          <h2 class="bento-h2">Противоречия в профиле</h2>
          <p class="tiny muted" style="margin:2px 0 0">Где ваши черты спорят друг с другом и где это плюс.</p>
        </div>
        <div class="bento bento-sub">
          ${synth.contradictions
            .map(
              (c) => `<div class="contra-card bento-span-6">
                <div class="contra-title">${escapeHTML(c.title)}</div>
                <p class="small muted" style="margin:6px 0">${escapeHTML(c.tension)}</p>
                <p class="small" style="margin:0"><b>Плюс:</b> ${escapeHTML(c.superpower)}</p>
              </div>`,
            )
            .join("")}
        </div>
      </div>`
    : "";

  const manualHtml = synth.userManual.length
    ? `<div class="bento-tile bento-span-12">
        <div class="row-between" style="flex-wrap:wrap;gap:8px">
          <div>
            <h2 class="bento-h2">Инструкция ко мне</h2>
            <p class="tiny muted" style="margin:2px 0 0">Коротко о том, как с вами удобнее работать.</p>
          </div>
          <button class="btn btn-outline btn-sm no-print" data-action="copy-manual">${icon("clipboard-list")} Скопировать</button>
        </div>
        <div class="manual-grid">
          ${synth.userManual
            .map(
              (m) => `<div class="manual-item">
                <div class="eyebrow">${escapeHTML(m.label)}</div>
                <div class="small" style="font-weight:600;margin-top:4px">${escapeHTML(m.value)}</div>
                <p class="tiny muted" style="margin:4px 0 0">${escapeHTML(m.detail)}</p>
              </div>`,
            )
            .join("")}
        </div>
      </div>`
    : "";

  const topQuestions = synth.interviewQuestions.slice(0, 3);
  const moreQuestions = synth.interviewQuestions.slice(3);

  const renderQItem = (item) => `<li class="interview-item">
    <div class="small" style="font-weight:500">${escapeHTML(item.q)}</div>
    <div class="tiny muted" style="margin-top:2px">${escapeHTML(item.why)}</div>
  </li>`;

  const interviewHtml = `<div class="bento-tile bento-span-7">
    <div class="row-between" style="flex-wrap:wrap;gap:8px">
      <div>
        <h2 class="bento-h2">Вопросы на собеседование</h2>
        <p class="tiny muted" style="margin:2px 0 0">Чтобы сразу понять, подходит ли вам команда.</p>
      </div>
      <button class="btn btn-outline btn-sm no-print" data-action="copy-interview">${icon("clipboard-list")} Скопировать</button>
    </div>
    <ul class="interview-list">${topQuestions.map(renderQItem).join("")}</ul>
    ${
      moreQuestions.length
        ? `<details class="bento-more no-print">
            <summary>Ещё ${moreQuestions.length}</summary>
            <ul class="interview-list" style="margin-top:10px">${moreQuestions.map(renderQItem).join("")}</ul>
          </details>`
        : ""
    }
  </div>`;

  const aiTileHtml = `<div class="bento-tile bento-tile--muted bento-span-5 no-print">
    <div>
      <h2 class="bento-h2">Промпт для ИИ-разбора</h2>
      <p class="small muted" style="margin-top:4px">Скопируйте в ChatGPT, Claude или Gemini — данные остаются в браузере.</p>
    </div>
    <div class="stack" style="gap:10px">
      <button class="btn btn-primary btn-sm" data-action="copy-ai-prompt" style="width:100%">${icon("sparkles")} Скопировать промпт</button>
      <details class="bento-more">
        <summary>Показать текст</summary>
        <pre class="ai-prompt-pre">${escapeHTML(aiPrompt)}</pre>
      </details>
    </div>
  </div>`;

  return `<div class="back-row no-print"><button class="btn btn-ghost btn-sm" data-action="home">${icon("arrow-left")} На главную</button></div>

    <div class="bento fade">
      <div class="bento-tile bento-span-7">
        <div class="row-between" style="flex-wrap:wrap;gap:8px;align-items:flex-end">
          <h1 style="font-size:22px">Мой сводный профиль</h1>
          <div class="bento-kpi-inline">
            <span class="bento-kpi-num">${synth.completedCount}</span>
            <span class="tiny muted">/ ${synth.totalCount} (${percent}%)</span>
          </div>
        </div>
        <div class="no-print">${renderProgress(synth.completedCount, synth.totalCount)}</div>
        <p class="tiny muted" style="margin:0">${synth.completedCount < 4 ? "Пройдите ещё 2–3 теста, чтобы дополнить картину." : "Обновляется автоматически после каждого теста."}</p>
      </div>

      <div class="bento-tile bento-tile--muted bento-span-5 no-print" data-spotlight="profile-ai">
        <div class="eyebrow">Действия</div>
        <div class="bento-actions-grid">
          <button class="btn btn-primary btn-sm" data-action="copy-ai-prompt">${icon("sparkles")} Промпт для ИИ</button>
          <button class="btn btn-outline btn-sm" data-action="print-dossier">${icon("download")} PDF / Печать</button>
          <button class="btn btn-outline btn-sm" data-action="open-compare">${icon("handshake")} Сравнить</button>
          <button class="btn btn-outline btn-sm" data-action="open-team">${icon("users")} Команда</button>
        </div>
      </div>

      <div class="bento-tile bento-span-4">
        <div class="eyebrow">Опоры</div>
        ${
          synth.strengths.length
            ? `<ul class="bento-list">${synth.strengths.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}</ul>`
            : `<p class="small muted" style="margin:0">Пройдите тест интересов или Холланда.</p>
               <button class="btn btn-outline btn-sm no-print" data-action="open-test" data-id="interests">Пройти ${icon("arrow-right")}</button>`
        }
      </div>

      <div class="bento-tile bento-span-4">
        <div class="eyebrow">Среда</div>
        ${
          synth.environment.length
            ? `<ul class="bento-list">${synth.environment.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}</ul>`
            : `<p class="small muted" style="margin:0">Пройдите «Биовремя» или «Мотивы».</p>
               <button class="btn btn-outline btn-sm no-print" data-action="open-test" data-id="biotime">Биовремя ${icon("arrow-right")}</button>`
        }
      </div>

      <div class="bento-tile bento-span-4">
        <div class="eyebrow">Что выматывает</div>
        ${
          synth.drains.length
            ? `<ul class="bento-list">${synth.drains.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}</ul>`
            : `<p class="small muted" style="margin:0">Отметьте нежелательные условия работы.</p>
               <button class="btn btn-outline btn-sm no-print" data-action="open-test" data-id="anti-career">Анти-профориентатор ${icon("arrow-right")}</button>`
        }
      </div>

      ${contradictionsHtml}
      ${manualHtml}
      ${interviewHtml}
      ${aiTileHtml}

      <div class="bento-tile bento-tile--muted bento-span-12">
        <div class="row-between" style="flex-wrap:wrap;gap:8px">
          <h2 class="bento-h2">Пройдено (${synth.completedCount})</h2>
          <button class="btn btn-ghost btn-sm no-print" data-action="history">Вся история ${icon("arrow-right")}</button>
        </div>
        <div class="bento-mini-grid">${visibleSummary}</div>
        ${
          extraSummary
            ? `<details class="bento-more no-print">
                <summary>Показать остальные (${summaryRows.length - 6})</summary>
                <div class="bento-mini-grid" style="margin-top:10px">${extraSummary}</div>
              </details>`
            : ""
        }
      </div>
    </div>`;
}
