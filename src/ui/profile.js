import { getTest, registry } from "../data/registry.js";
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
      <h1 style="font-size:24px;margin-bottom:14px">Мой сводный профиль</h1>
      <div class="card card-secondary"><div class="empty">
        <div class="empty-title">Профиль пока пуст</div>
        <p class="small muted empty-desc">Пройдите 2–3 теста, и здесь автоматически соберутся единая картина, «Инструкция ко мне», детектор противоречий, вопросы для собеседования и готовый промпт для ИИ-разбора.</p>
        <div class="wrap" style="justify-content:center;margin-top:16px">
          <button class="btn btn-primary" data-action="open-test" data-id="interests">${icon("play")} Начать со склонностей</button>
          <button class="btn btn-outline" data-action="home">${icon("layout-grid")} Выбрать маршрут</button>
        </div>
      </div></div>`;
  }

  const aiPrompt = buildAiPrompt(state);

  const summaryRows = registry
    .map((meta) => {
      const rec = synth.latest[meta.id];
      if (!rec) return "";
      const leadName =
        meta.kind === "reflection"
          ? ((rec.answers && rec.answers.text) || (state.notes && state.notes[meta.id]) || "").slice(0, 120)
          : getLeadName(meta, rec);
      if (!leadName) return "";
      return `<div class="profile-row">
        <span class="pr-icon" aria-hidden="true">${icon(meta.icon)}</span>
        <div class="pr-main">
          <div class="tiny muted">${escapeHTML(meta.title)} · ${formatDate(rec.date)}</div>
          <div class="small"><b>${escapeHTML(leadName)}</b></div>
        </div>
        <button class="btn btn-ghost btn-sm no-print" data-action="open-result" data-id="${escapeHTML(meta.id)}" data-rid="${escapeHTML(rec.id)}">${icon("eye")} Открыть</button>
      </div>`;
    })
    .filter(Boolean)
    .join("");

  const contradictionsHtml = synth.contradictions.length
    ? `<section class="card fade" style="margin-top:16px">
        <div class="card-header">
          <div class="card-title">Детектор внутренних противоречий</div>
          <div class="card-desc">Интересные натяжения между вашими тестами — и как превратить их в суперсилу.</div>
        </div>
        <div class="card-content stack">
          ${synth.contradictions
            .map(
              (c) => `<div class="contra-card">
                <div class="contra-title">${escapeHTML(c.title)}</div>
                <p class="small muted" style="margin:6px 0">${escapeHTML(c.tension)}</p>
                <p class="small"><b>Где это суперсила:</b> ${escapeHTML(c.superpower)}</p>
              </div>`,
            )
            .join("")}
        </div>
      </section>`
    : "";

  const manualHtml = synth.userManual.length
    ? `<section class="card fade" style="margin-top:16px">
        <div class="card-header row-between">
          <div>
            <div class="card-title">Инструкция ко мне (Personal User Manual)</div>
            <div class="card-desc">Готовый README о вашем стиле работы — удобно отправить руководителю или команде.</div>
          </div>
          <button class="btn btn-outline btn-sm no-print" data-action="copy-manual">${icon("clipboard-list")} Скопировать Markdown</button>
        </div>
        <div class="card-content">
          <div class="manual-grid">
            ${synth.userManual
              .map(
                (m) => `<div class="manual-item">
                  <div class="eyebrow">${escapeHTML(m.label)}</div>
                  <div class="small" style="font-weight:600;margin-top:4px">${escapeHTML(m.value)}</div>
                  <p class="small muted" style="margin-top:4px">${escapeHTML(m.detail)}</p>
                </div>`,
              )
              .join("")}
          </div>
        </div>
      </section>`
    : "";

  const interviewHtml = `<section class="card fade" style="margin-top:16px">
    <div class="card-header row-between">
      <div>
        <div class="card-title">Персональные вопросы для собеседования</div>
        <div class="card-desc">Задайте их работодателю, чтобы не выгореть через 3 месяца.</div>
      </div>
      <button class="btn btn-outline btn-sm no-print" data-action="copy-interview">${icon("clipboard-list")} Скопировать список</button>
    </div>
    <div class="card-content">
      <ul class="interview-list">
        ${synth.interviewQuestions
          .map(
            (item) => `<li class="interview-item">
              <div class="small" style="font-weight:500">${escapeHTML(item.q)}</div>
              <div class="tiny muted">${escapeHTML(item.why)}</div>
            </li>`,
          )
          .join("")}
      </ul>
    </div>
  </section>`;

  return `<div class="back-row no-print"><button class="btn btn-ghost btn-sm" data-action="home">${icon("arrow-left")} На главную</button></div>
    <div class="row-between" style="margin-bottom:16px;flex-wrap:wrap;gap:10px">
      <div>
        <h1 style="font-size:24px">Мой сводный профиль</h1>
        <p class="small muted" style="margin-top:4px">Пройдено ${synth.completedCount} из ${synth.totalCount} методик (${pct(synth.completedCount, synth.totalCount)}%).</p>
      </div>
      <div class="wrap no-print" data-spotlight="profile-ai">
        <button class="btn btn-primary btn-sm" data-action="copy-ai-prompt">${icon("sparkles")} Промпт для ИИ</button>
        <button class="btn btn-outline btn-sm" data-action="print-dossier">${icon("download")} PDF / Печать</button>
        <button class="btn btn-outline btn-sm" data-action="open-compare">${icon("handshake")} Сравнить с другом</button>
        <button class="btn btn-outline btn-sm" data-action="open-team">${icon("users")} Команда</button>
      </div>
    </div>
    <div class="no-print" style="margin-bottom:18px">${renderProgress(synth.completedCount, synth.totalCount)}</div>

    <section class="card fade">
      <div class="card-header">
        <div class="card-title">Общая картина</div>
        <div class="card-desc">Синтез всех пройденных методик на вашем устройстве.</div>
      </div>
      <div class="card-content">
        <div class="synth-grid">
          <div class="synth-col">
            <div class="eyebrow">Опоры и сильные грани</div>
            ${synth.strengths.length ? `<ul class="small" style="margin:8px 0 0;padding-left:18px">${synth.strengths.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}</ul>` : '<p class="small muted" style="margin-top:6px">Пройдите тесты интересов, Холланда или Белбина.</p>'}
          </div>
          <div class="synth-col">
            <div class="eyebrow">Комфортная среда</div>
            ${synth.environment.length ? `<ul class="small" style="margin:8px 0 0;padding-left:18px">${synth.environment.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}</ul>` : '<p class="small muted" style="margin-top:6px">Пройдите «Биовремя» и «Мотивы», чтобы уточнить среду.</p>'}
          </div>
          <div class="synth-col">
            <div class="eyebrow">Что будет выматывать</div>
            ${synth.drains.length ? `<ul class="small" style="margin:8px 0 0;padding-left:18px">${synth.drains.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}</ul>` : '<p class="small muted" style="margin-top:6px">Пройдите «Анти-профориентатор», чтобы зафиксировать красные флаги.</p>'}
          </div>
        </div>
      </div>
    </section>

    ${contradictionsHtml}
    ${manualHtml}
    ${interviewHtml}

    <section class="card card-secondary fade no-print" style="margin-top:16px">
      <div class="card-header row-between">
        <div>
          <div class="card-title">Промпт для ИИ-разбора</div>
          <div class="card-desc">Скопируйте в ChatGPT, Claude или Gemini — 100% приватно, без отправки данных с сайта.</div>
        </div>
        <button class="btn btn-primary btn-sm" data-action="copy-ai-prompt">${icon("clipboard-list")} Скопировать промпт</button>
      </div>
      <div class="card-content">
        <details>
          <summary class="small muted" style="cursor:pointer">Показать текст промпта</summary>
          <pre class="ai-prompt-pre">${escapeHTML(aiPrompt)}</pre>
        </details>
      </div>
    </section>

    <section class="card card-secondary fade" style="margin-top:16px">
      <div class="card-header">
        <div class="card-title">Все пройденные методики (${synth.completedCount})</div>
      </div>
      <div class="card-content">${summaryRows}</div>
    </section>`;
}
