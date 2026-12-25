import { getTest } from "../data/registry.js";
import { EXPERIMENT_CHECKS } from "../data/workshop-shared.js";
import { escapeHTML, formatDate, icon, pct, pluralPoints } from "../utils.js";
import { renderBackHead } from "./shell.js";
import { renderRoleExplain } from "./test-views.js";

const NEXT_STEPS = {
  interests: ["holland", "matrix", "golden-zone"],
  holland: ["matrix", "day-cases", "hybrid-lab"],
  matrix: ["day-cases", "motives", "career-sprint"],
  motives: ["anti-career", "golden-zone", "career-sprint"],
  calling: ["motives", "golden-zone", "career-sprint"],
  "day-cases": ["belbin", "matrix", "t-shaped"],
  thinking: ["interests", "belbin", "t-shaped"],
  leonhard: ["coping-norman", "criticism", "anti-career"],
  "seven-radicals": ["belbin", "thomas", "hybrid-pitch"],
  temperament: ["biotime", "thinking", "holland"],
  "emotional-intelligence": ["thomas", "criticism", "belbin"],
  belbin: ["thomas", "day-cases", "t-shaped"],
  "coping-norman": ["coping-lazarus", "biotime", "anti-career"],
  "coping-lazarus": ["thomas", "criticism", "anti-career"],
  thomas: ["criticism", "belbin", "emotional-intelligence"],
  biotime: ["temperament", "anti-career", "career-sprint"],
  criticism: ["thomas", "emotional-intelligence", "hybrid-pitch"],
  "anti-career": ["motives", "matrix", "career-sprint"],
  "hybrid-lab": ["golden-zone", "hybrid-pitch", "career-sprint"],
  "golden-zone": ["t-shaped", "hybrid-pitch", "career-sprint"],
  "t-shaped": ["hybrid-pitch", "career-sprint", "belbin"],
  "hybrid-pitch": ["career-sprint", "day-cases", "motives"],
  "career-sprint": ["anti-career", "hybrid-pitch", "motives"],
};

function fieldRow(label, value) {
  return `<div class="ws-result-field"><div class="eyebrow">${escapeHTML(label)}</div><p>${escapeHTML(value || "—")}</p></div>`;
}

function tagList(items) {
  return items && items.length
    ? `<div class="prof-list">${items.map((item) => `<span class="prof">${escapeHTML(item)}</span>`).join("")}</div>`
    : '<p class="small muted">Пока нет совпадений.</p>';
}

function renderSoftDisclaimer(testId) {
  if (testId !== "leonhard" && testId !== "seven-radicals") return "";
  return `<div class="disclaimer-box" role="note">
    <b>Термины без страха:</b> слова вроде «шизоидный», «истероидный», «эпилептоидный» или «дистимический» пришли из классической характерологии. Здесь они описывают <b>привычный стиль поведения и энергии</b>, а не медицинский диагноз. У любого здорового человека сочетаются разные черты.
  </div>`;
}

function renderNextSteps(testId) {
  const ids = NEXT_STEPS[testId] || ["interests", "holland", "career-sprint"];
  const cards = ids
    .map(getTest)
    .filter(Boolean)
    .map(
      (meta) => `<button class="next-step-card" data-action="open-test" data-id="${escapeHTML(meta.id)}">
        <span class="pr-icon" aria-hidden="true">${icon(meta.icon)}</span>
        <span class="next-step-main">
          <span class="small" style="font-weight:600;display:block">${escapeHTML(meta.title)}</span>
          <span class="tiny muted">${escapeHTML(meta.duration || meta.meta)}</span>
        </span>
        ${icon("arrow-right")}
      </button>`,
    )
    .join("");

  return `<section class="card card-secondary no-print fade" style="margin-top:20px">
    <div class="card-content">
      <div class="row-between" style="flex-wrap:wrap;gap:8px;margin-bottom:10px">
        <div>
          <h2 style="font-size:15px">Что делать дальше</h2>
          <p class="small muted">Уточните результат смежной методикой или посмотрите единую картину в сводном профиле.</p>
        </div>
        <button class="btn btn-outline btn-sm" data-action="open-profile">${icon("sparkles")} Мой сводный профиль</button>
      </div>
      <div class="next-steps-grid">${cards}</div>
    </div>
  </section>`;
}

function renderWorkshopResult(test, computed, rid) {
  if (test.workshop === "hybrid") {
    const combos = (computed.combos || []).slice(0, 8).map((pair) => pair.join(" + "));
    return `<div class="card"><div class="card-content">
      <div class="lead-box">
        <div class="eyebrow">Гибридная гипотеза</div>
        <h3 style="margin-top:6px">${escapeHTML(computed.lead.name)}</h3>
        <p class="small muted" style="margin-top:6px">Выбрано навыков: ${computed.skills.length}; возможных пар: ${computed.pairCount}.</p>
      </div>
      <div class="result-block" style="margin-top:20px"><h3>Формула профессии</h3><p class="ws-pitch">${escapeHTML(computed.pitch)}</p></div>
      <div class="result-block"><h3>Другие возможные пары для исследования</h3>${tagList(combos)}${computed.pairCount > combos.length ? `<p class="small muted" style="margin-top:8px">Показаны первые ${combos.length} сочетаний из ${computed.pairCount}.</p>` : ""}</div>
      <div class="result-block"><h3>Следующий тест</h3><p>Сделайте один небольшой пример продукта и покажите его 3 представителям аудитории. Спросите, какую задачу он решает и стали бы они пользоваться результатом или платить за него.</p></div>
    </div></div>`;
  }

  if (test.workshop === "golden-zone") {
    const pairs = [
      ["Нравится и востребовано", computed.pairLP],
      ["Нравится и получается", computed.pairLS],
      ["Востребовано и получается", computed.pairPS],
    ];
    return `<div class="card"><div class="card-content">
      <div class="lead-box">
        <div class="eyebrow">Точка пересечения трёх кругов</div>
        <h3 style="margin-top:6px">${escapeHTML(computed.lead.name)}</h3>
        <p class="small muted" style="margin-top:6px">Совпадений во всех трёх списках: ${computed.all.length}.</p>
      </div>
      <div class="result-block" style="margin-top:20px">
        <h3>Золотая зона</h3>
        ${tagList(computed.all)}
        ${computed.all.length ? '<p class="small muted" style="margin-top:8px">Рассматривайте найденные темы как направления для проверки, а не окончательный выбор карьеры.</p>' : '<p class="small muted" style="margin-top:8px">Проверьте, не описываете ли вы одну тему разными словами. Если пересечения действительно нет, начните с наиболее сильного частичного совпадения.</p>'}
      </div>
      ${pairs.map(([title, list]) => `<div class="result-block"><h3>${escapeHTML(title)}</h3>${tagList(list)}</div>`).join("")}
      <div class="result-block"><h3>Что делать дальше</h3><p>Выберите одно частичное или полное пересечение и проверьте его реальным действием: мини-проектом, разговором с практиком или изучением конкретных вакансий.</p></div>
    </div></div>`;
  }

  if (test.workshop === "t-shaped") {
    const bars = (computed.areas || [])
      .map(
        (area) => `<div class="scale-row">
          <div class="scale-head"><span class="scale-name">${escapeHTML(area.name)}</span><span class="scale-val">${area.value} / 5</span></div>
          <div class="bar"><i style="width:${pct(area.value, 5)}%;background:var(--chart-1)"></i></div>
        </div>`,
      )
      .join("");
    return `<div class="card"><div class="card-content">
      <div class="lead-box">
        <div class="eyebrow">Ваш профиль по самооценке</div>
        <h3 style="margin-top:6px">${escapeHTML(computed.lead.name)}</h3>
        <p class="small muted" style="margin-top:6px">Средняя оценка глубины: ${computed.avg.toFixed(1)} / 5 · смежных навыков: ${computed.breadth.length}</p>
      </div>
      <div class="result-block" style="margin-top:20px"><h3>Вертикаль — глубокая экспертиза</h3>${bars || '<p class="muted small">Не выбрана.</p>'}</div>
      <div class="result-block"><h3>Горизонталь — смежные навыки</h3>${tagList(computed.breadth)}</div>
      <div class="result-block"><h3>Рекомендация</h3><p>${escapeHTML(computed.advice)}</p><p class="small muted">Шкала субъективная. Подтверждайте уровень сложностью задач, самостоятельностью, качеством результата и внешней обратной связью.</p></div>
    </div></div>`;
  }

  if (test.workshop === "pitch") {
    return `<div class="card"><div class="card-content">
      <div class="lead-box">
        <div class="eyebrow">Позиционирование</div>
        <h3 style="margin-top:6px">${escapeHTML(computed.lead.name)}</h3>
      </div>
      <div class="result-block" style="margin-top:20px">
        <h3>Собранный питч</h3>
        <p class="ws-pitch">${escapeHTML(computed.text)}</p>
        <button class="btn btn-outline btn-sm no-print" data-action="copy-workshop-text" data-id="${escapeHTML(test.id)}" data-rid="${escapeHTML(rid || "")}">${icon("clipboard-list")} Скопировать питч</button>
      </div>
      <div class="result-block">
        <h3>На чём держится аргумент</h3>
        ${fieldRow("Аудитория", computed.audience)}
        ${fieldRow("Результат", computed.outcome)}
        ${fieldRow("Пример", computed.example)}
        ${fieldRow("Метрика", computed.metric)}
      </div>
      <p class="small muted">Пример с +23% к кликам и +15% к удержанию — иллюстрация формата. Используйте только собственные подтверждённые результаты и цифры.</p>
    </div></div>`;
  }

  const checksHtml = EXPERIMENT_CHECKS.map((item) => {
    const done = (computed.checks || []).includes(item.key);
    return `<label class="ws-check-row ws-check-result"><span class="${done ? "ws-check-mark" : "ws-check-empty"}">${done ? "✓" : "—"}</span><span>${escapeHTML(item.label)}</span></label>`;
  }).join("");

  return `<div class="card"><div class="card-content">
    <div class="lead-box">
      <div class="eyebrow">Проверяемая карьерная гипотеза</div>
      <h3 style="margin-top:6px">${escapeHTML(computed.hypothesis)}</h3>
      <p class="small muted" style="margin-top:6px">Собрано подтверждений: ${(computed.checks || []).length} из 3.</p>
    </div>
    <div class="result-block" style="margin-top:20px">
      ${fieldRow("Аудитория", computed.audience)}
      ${fieldRow("Проблема", computed.problem)}
      ${fieldRow("Минимальный эксперимент", computed.experiment)}
      ${fieldRow("Критерий успеха", computed.metric)}
    </div>
    <div class="result-block">
      <div class="row-between" style="flex-wrap:wrap;gap:8px;margin-bottom:10px">
        <h3 style="margin:0">План на 7 дней</h3>
        <button class="btn btn-primary btn-sm no-print" data-action="export-sprint-ics" data-spotlight="sprint-ics" data-id="${escapeHTML(test.id)}" data-rid="${escapeHTML(rid || "")}">${icon("clock")} Добавить план в календарь (.ics)</button>
      </div>
      <div class="ws-timeline">${(computed.steps || []).map((step) => `<div><b>${escapeHTML(step.day)}</b><span><strong>${escapeHTML(step.title)}</strong><br>${escapeHTML(step.body)}</span></div>`).join("")}</div>
    </div>
    <div class="result-block"><h3>Статус проверок</h3><div class="ws-check-list">${checksHtml}</div></div>
  </div></div>`;
}

export function renderResultBody(test, computed, rid = "") {
  if (test.kind === "workshop") return renderWorkshopResult(test, computed, rid);

  if (test.resultType === "temperament") {
    return `<div class="card"><div class="card-content">
      <div class="lead-box">
        <div class="eyebrow">Ориентировочный результат по схеме</div>
        <h3 style="margin-top:6px">${escapeHTML(computed.temperament)}</h3>
        <div class="row" style="margin-top:10px;flex-wrap:wrap">
          <span class="badge">Общительность: ${computed.extroversion} / 17</span>
          <span class="badge">Шкала «Стабильность»: ${computed.stability} / 17</span>
          <span class="badge ${computed.validity > 3 ? "badge-warning" : "badge-muted"}">Проверка: ${computed.validity} / 6</span>
        </div>
      </div>
      <div class="result-block" style="margin-top:22px">
        <h3>Профиль по шкалам</h3>
        ${computed.scales
          .map(
            (s) => `<div class="scale-row">
              <div class="scale-head"><span class="scale-name">${escapeHTML(s.name)}</span><span class="scale-val">${s.value} / ${s.max} · ${escapeHTML(s.level)}</span></div>
              <div class="bar" role="img" aria-label="${escapeHTML(s.name)}: ${s.value} из ${s.max}"><i style="width:${pct(s.value, s.max)}%;background:${s.color || "var(--chart-1)"}"></i></div>
            </div>`,
          )
          .join("")}
      </div>
      <div class="result-block"><h3>Что это значит</h3><div class="small">${computed.summary}</div></div>
    </div></div>`;
  }

  if (test.kind === "matrix") {
    return `<div class="card"><div class="card-content">
      <div class="lead-box">
        <div class="eyebrow">Выбор</div>
        <h3 style="margin-top:6px">${escapeHTML(computed.lead.name)}</h3>
      </div>
      <div class="result-block" style="margin-top:20px">
        <h3>Подходящие профессии</h3>
        <div class="prof-list">${(computed.professions || []).map((p) => `<span class="prof">${escapeHTML(p)}</span>`).join("") || '<span class="muted small">Профессии не указаны</span>'}</div>
      </div>
      <p class="small muted" style="margin-top:18px">Присмотритесь: почитайте, поговорите с практиками, попробуйте сами.</p>
    </div></div>`;
  }

  if (test.kind === "tournament") {
    return `<div class="card"><div class="card-content">
      <div class="lead-box">
        <div class="eyebrow">Главный мотив</div>
        <h3 style="margin-top:6px">${escapeHTML(computed.winner)}</h3>
      </div>
      <div class="result-block" style="margin-top:20px">
        <h3>Последовательность выбора</h3>
        <ol class="small muted" style="padding-left:20px;margin:0">
          ${(computed.picks || []).map((p) => `<li style="margin-bottom:4px">${escapeHTML(p)}</li>`).join("")}
        </ol>
      </div>
    </div></div>`;
  }

  if (test.kind === "reflection") {
    return `<div class="card"><div class="card-content">
      <div class="result-block">
        <h3>Ваш текст</h3>
        <p style="white-space:pre-wrap">${escapeHTML(computed.text)}</p>
      </div>
    </div></div>`;
  }

  const belbinLegend =
    test.resultType === "belbin"
      ? `<div class="card card-secondary role-legend-card" style="margin-top:16px"><div class="card-content">
          <details class="role-legend role-legend--card">
            <summary>${icon("users")} Расшифровка ролей</summary>
            <div class="role-legend-body">
              <p class="small muted">Что означает каждая роль в команде — от самой сильной у вас к самой слабой.</p>
              ${computed.scales
                .map((s) =>
                  renderRoleExplain(
                    test.roles.find((r) => r.key === s.key),
                    s.value,
                  ),
                )
                .join("")}
            </div>
          </details>
        </div></div>`
      : "";

  return `${renderSoftDisclaimer(test.id)}<div class="card"><div class="card-content">
    <div class="lead-box">
      <div class="eyebrow">Главное</div>
      <h3 style="margin-top:6px">${escapeHTML(computed.lead.name)}</h3>
      <div class="row" style="margin-top:8px;flex-wrap:wrap">
        ${computed.lead.value != null ? `<span class="badge badge-primary">${computed.lead.value} ${pluralPoints(computed.lead.value)}</span>` : ""}
        ${computed.lead.level ? `<span class="badge">${escapeHTML(computed.lead.level)}</span>` : ""}
      </div>
    </div>
    <div class="result-block" style="margin-top:22px">
      <h3>Профиль</h3>
      ${(computed.scales || [])
        .map(
          (s) => `<div class="scale-row">
            <div class="scale-head">
              <span class="scale-name">${escapeHTML(s.name)}</span>
              <span class="scale-val">${s.value} / ${s.max} · ${escapeHTML(s.level)}</span>
            </div>
            <div class="bar" role="img" aria-label="${escapeHTML(s.name)}: ${s.value} из ${s.max}"><i style="width:${pct(s.value, s.max)}%;background:${s.color || "var(--chart-1)"}"></i></div>
          </div>`,
        )
        .join("")}
    </div>
    <div class="result-block">
      <h3>Что это значит</h3>
      <div class="small">${computed.summary}</div>
    </div>
  </div></div>${belbinLegend}`;
}

export function renderResultView(test, record, computed) {
  return `${renderBackHead(test, `<span class="badge badge-muted">${formatDate(record.date)}</span>`)}
    ${renderResultBody(test, computed, record.id)}
    <div class="row no-print" style="margin-top:24px;flex-wrap:wrap">
      <button class="btn btn-primary" data-action="share" data-id="${escapeHTML(test.id)}" data-rid="${escapeHTML(record.id)}">${icon("share")} Поделиться</button>
      <button class="btn btn-outline" data-action="print-dossier">${icon("download")} PDF / Печать</button>
      <button class="btn btn-outline" data-action="restart" data-id="${escapeHTML(test.id)}">${icon("rotate-ccw")} Пройти заново</button>
    </div>
    ${renderNextSteps(test.id)}`;
}

export const renderResult = renderResultView;
