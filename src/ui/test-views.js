import { MAX_NOTE_LEN } from "../config.js";
import { getTest } from "../data/registry.js";
import {
  habrCareerUrl,
  hhSearchUrl,
  matchProfessions,
} from "../data/professions-catalog.js";
import { answeredCount, getTestInput, tournamentProgress } from "../state.js";
import {
  collapseBtn,
  escapeHTML,
  icon,
  pct,
  pluralPoints,
  sumArr,
} from "../utils.js";
import { renderBackHead, renderProgress } from "./shell.js";

function renderOptionButton(value, label, pressed, keyHint) {
  return `<button class="option" data-action="answer" data-value="${escapeHTML(value)}" aria-pressed="${pressed}">
    <span class="kbd" aria-hidden="true">${keyHint}</span>
    <span class="option-text">${escapeHTML(label)}</span>
  </button>`;
}

export function renderTestIntro(test) {
  const meta = getTest(test.id) || test;
  const disclaimer = meta.softDisclaimer
    ? `<div class="disclaimer-box" style="margin-top:14px" role="note">
        <b>Термины без страха:</b> названия шкал взяты из классической характерологии — они описывают привычный стиль поведения, а не медицинские диагнозы.
      </div>`
    : "";

  return `${renderBackHead(test, meta.duration ? `<span class="badge">${escapeHTML(meta.duration)}</span>` : "")}
    <div class="bento fade">
      <div class="bento-tile bento-tile--accent bento-span-8">
        <div>
          <div class="eyebrow">О методике</div>
          <p style="margin:10px 0 0;font-size:15.5px;line-height:1.55">${escapeHTML(meta.preview || test.brief)}</p>
          ${disclaimer}
        </div>
        <div class="row" style="margin-top:8px;flex-wrap:wrap">
          <button class="btn btn-primary btn-lg" data-action="start-test" data-id="${escapeHTML(test.id)}">${icon("play")} Начать</button>
        </div>
      </div>

      <div class="bento-tile bento-tile--muted bento-span-4">
        <div class="eyebrow">Коротко</div>
        <ul class="bento-check-list">
          ${meta.duration ? `<li><b>Время:</b> ${escapeHTML(meta.duration)}</li>` : ""}
          ${meta.meta ? `<li><b>Формат:</b> ${escapeHTML(meta.meta)}</li>` : ""}
          <li><b>Сохранение:</b> локально, можно прерваться</li>
        </ul>
      </div>
    </div>`;
}

export function renderRoleExplain(role, score = null) {
  const badge =
    score == null
      ? ""
      : `<span class="badge ${score >= 18 ? "badge-success" : score >= 11 ? "badge-primary" : "badge-muted"}">${score} ${pluralPoints(score)}</span>`;
  return `<div class="role-explain">
    <div class="role-explain-head">
      <span class="role-dot" style="background:${role.color}" aria-hidden="true"></span>
      <b>${escapeHTML(role.name)}</b>
      <span class="muted small">— ${escapeHTML(role.sub)}</span>
      <span class="spacer"></span>${badge}
    </div>
    <p class="small role-alias">${escapeHTML(role.alias)}</p>
    <p class="small" style="margin-top:6px">${escapeHTML(role.desc)}</p>
    <p class="small muted" style="margin-top:4px"><b>Как использовать:</b> ${escapeHTML(role.use)}</p>
    <p class="small muted" style="margin-top:4px"><b>Допустимая слабость:</b> ${escapeHTML(role.weak)}</p>
  </div>`;
}

export function renderRoleLegend(test) {
  return `<details class="role-legend no-print">
    <summary>${icon("users")} Расшифровка ролей: кто есть кто в команде</summary>
    <div class="role-legend-body">
      <p class="small muted">Роль — это не должность, а привычный способ приносить пользу команде. Сильных ролей обычно 2–3, остальные функции лучше закрывать партнёрами.</p>
      ${test.roles.map((role) => renderRoleExplain(role)).join("")}
    </div>
  </details>`;
}

export function renderSwipeTest(test, state, uiState) {
  const items = test.items || [];
  const total = items.length;
  const qIndex = Math.min(uiState.q || 0, total - 1);
  const answers = state.answers[test.id] || {};
  const doneCount = answeredCount(test, answers);
  const current = items[qIndex];
  const currentAnswer = answers[qIndex];
  const allAnswered = doneCount >= total;
  const isLast = qIndex === total - 1;

  return `${renderBackHead(
    test,
    `${collapseBtn("btn-ghost", `data-action="reset-test" data-id="${escapeHTML(test.id)}"`, "Сбросить", "rotate-ccw")}
     ${allAnswered ? `<button class="btn btn-primary btn-sm" data-action="finish" data-id="${escapeHTML(test.id)}">${icon("eye")} Результат</button>` : ""}`,
  )}
    <div class="q-progress">
      <span class="q-counter">${qIndex + 1} / ${total}</span>
      ${renderProgress(doneCount, total)}
      <span class="q-counter">${pct(doneCount, total)}%</span>
    </div>
    <div class="card question-card swipe-card fade" id="q-card" tabindex="-1">
      <div class="row-between">
        <span class="q-num">Условие ${qIndex + 1} из ${total}</span>
        <span class="badge">${escapeHTML(current.group)}</span>
      </div>
      <div class="q-text" style="margin-top:12px">${escapeHTML(current.label)}</div>
      <p class="small muted" style="margin-top:6px">Комфортно работать так каждый день?</p>
      <div class="swipe-actions" role="group" aria-label="Оценка условия">
        <button class="swipe-btn swipe-no${currentAnswer === "no" ? " is-picked" : ""}" data-action="swipe-answer" data-value="no" aria-pressed="${currentAnswer === "no"}">
          <span class="kbd" aria-hidden="true">1</span>
          <span>Точно НЕ моё</span>
        </button>
        <button class="swipe-btn swipe-maybe${currentAnswer === "maybe" ? " is-picked" : ""}" data-action="swipe-answer" data-value="maybe" aria-pressed="${currentAnswer === "maybe"}">
          <span class="kbd" aria-hidden="true">2</span>
          <span>Терпимо</span>
        </button>
        <button class="swipe-btn swipe-ok${currentAnswer === "ok" ? " is-picked" : ""}" data-action="swipe-answer" data-value="ok" aria-pressed="${currentAnswer === "ok"}">
          <span class="kbd" aria-hidden="true">3</span>
          <span>Нормально</span>
        </button>
      </div>
    </div>
    <div class="q-nav">
      <button class="btn btn-outline" data-action="swipe-prev" ${qIndex === 0 ? "disabled" : ""}>${icon("arrow-left")} Назад</button>
      <div class="spacer"></div>
      ${
        isLast && allAnswered
          ? `<button class="btn btn-primary btn-lg" data-action="finish" data-id="${escapeHTML(test.id)}">${icon("check")} Показать красные флаги</button>`
          : `<button class="btn btn-primary" data-action="swipe-next" ${isLast ? "disabled" : ""}>Далее ${icon("arrow-right")}</button>`
      }
    </div>
    <p class="hint no-print">Клавиши: <b>1</b> — точно нет, <b>2</b> — терпимо, <b>3</b> — нормально, <b>←</b> <b>→</b> — навигация.</p>`;
}

export function renderQuestionsTest(test, state, uiState) {
  const total = test.questions.length;
  const qIndex = uiState.q || 0;
  const answers = state.answers[test.id] || {};
  const doneCount = answeredCount(test, answers);
  const question = test.questions[qIndex];
  const currentAnswer = answers[qIndex];
  const allAnswered = doneCount >= total;

  let optionsHtml = "";
  if (test.kind === "binary") {
    optionsHtml = `<div class="options options-2" role="group" aria-label="Варианты ответа">
      ${renderOptionButton("yes", test.yesLabel, currentAnswer === "yes", "1")}
      ${renderOptionButton("no", test.noLabel, currentAnswer === "no", "2")}
    </div>`;
  } else if (test.kind === "choice") {
    optionsHtml =
      '<div class="options" role="group" aria-label="Варианты ответа">' +
      question.options
        .map((opt, idx) =>
          renderOptionButton(String(idx), opt.text, currentAnswer === idx, String(idx + 1)),
        )
        .join("") +
      "</div>";
  } else if (test.kind === "pairs") {
    optionsHtml = `<div class="options options-2" role="group" aria-label="Выберите вариант">
      ${renderOptionButton("a", question.a.n, currentAnswer === "a", "1")}
      ${renderOptionButton("b", question.b.n, currentAnswer === "b", "2")}
    </div>`;
  }

  const gridHtml = uiState.showGrid
    ? `<div class="card card-secondary no-print" style="margin-bottom:18px">
        <div class="card-content" style="padding:16px">
          <div class="row-between">
            <span class="small muted">Отвечено ${doneCount} из ${total}. Закрашенные — с ответом.</span>
            <button class="btn btn-ghost btn-sm" data-action="toggle-grid">${icon("chevron-up")} Свернуть</button>
          </div>
          <div class="qgrid">
            ${test.questions
              .map((_, idx) => {
                const isAnswered = answers[idx] !== undefined && answers[idx] !== null;
                const cls = ["qbtn"];
                if (isAnswered) cls.push("answered");
                if (idx === qIndex) cls.push("current");
                return `<button class="${cls.join(" ")}" data-action="goto" data-index="${idx}" aria-label="Вопрос ${idx + 1}${isAnswered ? ", отвечен" : ""}"${idx === qIndex ? ' aria-current="true"' : ""}>${idx + 1}</button>`;
              })
              .join("")}
          </div>
        </div>
      </div>`
    : "";

  const isLast = qIndex === total - 1;
  let nextBtn;
  if (isLast) {
    nextBtn = allAnswered
      ? `<button class="btn btn-primary btn-lg" data-action="finish" data-id="${escapeHTML(test.id)}">${icon("check")} Показать результат</button>`
      : `<button class="btn btn-primary" data-action="goto-missing">${icon("arrow-right")} К пропущенным (${total - doneCount})</button>`;
  } else {
    nextBtn = `<button class="btn btn-primary" data-action="next">Далее ${icon("arrow-right")}</button>`;
  }

  const keysHint =
    test.kind === "choice" && question.options?.length
      ? question.options
          .slice(0, 9)
          .map((_, idx) => idx + 1)
          .join(" / ")
      : "1 / 2";

  const promptText =
    test.kind === "pairs"
      ? test.pairPrompt || "Какая профессия вам ближе?"
      : question.text;

  return `${renderBackHead(
    test,
    `${collapseBtn("btn-outline", `data-action="toggle-grid" aria-expanded="${Boolean(uiState.showGrid)}"`, uiState.showGrid ? "Скрыть сетку" : "Сетка вопросов", "layout-grid")}
     ${collapseBtn("btn-ghost", `data-action="reset-test" data-id="${escapeHTML(test.id)}"`, "Сбросить", "rotate-ccw")}
     ${allAnswered && !isLast ? `<button class="btn btn-primary btn-sm" data-action="finish" data-id="${escapeHTML(test.id)}">${icon("eye")} Результат</button>` : ""}`,
  )}
    <div class="q-progress">
      <span class="q-counter">${qIndex + 1} / ${total}</span>
      ${renderProgress(doneCount, total)}
      <span class="q-counter">${pct(doneCount, total)}%</span>
    </div>
    ${gridHtml}
    <div class="card question-card fade" id="q-card" tabindex="-1">
      <div class="q-num">Вопрос ${qIndex + 1} из ${total}</div>
      <div class="q-text">${escapeHTML(promptText)}</div>
      ${optionsHtml}
    </div>
    <div class="q-nav">
      <button class="btn btn-outline" data-action="prev" ${qIndex === 0 ? "disabled" : ""}>${icon("arrow-left")} Назад</button>
      <div class="spacer"></div>
      ${nextBtn}
    </div>
    <p class="hint no-print">Прогресс сохраняется сам.<span class="kbd-hint"> Клавиши: <b>${keysHint}</b> — ответ, <b>←</b> <b>→</b> — вопросы.</span></p>`;
}

export function renderBelbinTest(test, state, uiState) {
  const total = test.sections.length;
  const sIndex = uiState.q || 0;
  const answers = state.answers[test.id] || {};
  const row =
    answers[sIndex] && answers[sIndex].length === 8
      ? answers[sIndex]
      : new Array(8).fill(0);
  const used = sumArr(row);
  const left = test.pointsPer - used;
  const doneSections = answeredCount(test, answers);
  const allDone = doneSections >= total;
  const isLast = sIndex === total - 1;
  const letters = test.letters || "АБВГДЕЖЗ";

  const rowsHtml = test.stmts[sIndex]
    .map(
      (stmt, idx) => `<div class="bel-row ${row[idx] > 0 ? "has" : ""}">
        <span class="bel-letter" aria-hidden="true">${letters[idx]}</span>
        <span class="bel-text">${escapeHTML(stmt.text)}</span>
        <span class="bel-step">
          <button class="btn btn-outline" data-action="bel-dec" data-i="${idx}" aria-label="Убрать балл: ${escapeHTML(stmt.text)}" ${row[idx] <= 0 ? "disabled" : ""}>−</button>
          <b class="bel-val mono" aria-label="Баллов: ${row[idx]}">${row[idx]}</b>
          <button class="btn btn-outline" data-action="bel-inc" data-i="${idx}" aria-label="Добавить балл: ${escapeHTML(stmt.text)}" ${left <= 0 ? "disabled" : ""}>+</button>
        </span>
      </div>`,
    )
    .join("");

  const sectionGrid = `<div class="qgrid" style="margin:0 0 16px">${test.sections
    .map((_, idx) => {
      const done = sumArr(answers[idx]) === test.pointsPer;
      return `<button class="qbtn${done ? " answered" : ""}${idx === sIndex ? " current" : ""}" data-action="bel-goto" data-index="${idx}" aria-label="Блок ${idx + 1}${done ? ", готов" : ""}">${idx + 1}</button>`;
    })
    .join("")}</div>`;

  let nextBtn;
  if (isLast) {
    nextBtn = allDone
      ? `<button class="btn btn-primary btn-lg" data-action="finish" data-id="${escapeHTML(test.id)}">${icon("check")} Показать результат</button>`
      : '<button class="btn btn-primary" disabled>Распределите все баллы</button>';
  } else {
    nextBtn = `<button class="btn btn-primary" data-action="bel-next" ${left ? "disabled" : ""}>Далее ${icon("arrow-right")}</button>`;
  }

  return `${renderBackHead(
    test,
    collapseBtn("btn-ghost", `data-action="reset-test" data-id="${escapeHTML(test.id)}"`, "Сбросить", "rotate-ccw"),
  )}
    ${renderRoleLegend(test)}
    <div class="q-progress">
      <span class="q-counter">Блок ${sIndex + 1} / ${total}</span>
      ${renderProgress(doneSections, total)}
      <span class="q-counter">${pct(doneSections, total)}%</span>
    </div>
    ${sectionGrid}
    <div class="card question-card fade" id="q-card" tabindex="-1">
      <div class="q-num">Блок ${sIndex + 1} из ${total}</div>
      <div class="q-text">${escapeHTML(test.sections[sIndex])}</div>
      <p class="small muted" style="margin:10px 0 0">Распределите <b>10 баллов</b> между утверждениями. Больше баллов — то, что подходит вам сильнее. Можно отдать все 10 одному или разделить на несколько.</p>
      <div class="bel-left">
        <span class="badge ${left === 0 ? "badge-success" : "badge-warning"}" aria-live="polite">Осталось: ${left} из ${test.pointsPer}</span>
        ${renderProgress(used, test.pointsPer)}
      </div>
      <div style="margin-top:14px">${rowsHtml}</div>
      <div class="row" style="margin-top:16px">
        <button class="btn btn-ghost btn-sm" data-action="bel-clear" ${used ? "" : "disabled"}>${icon("rotate-ccw")} Очистить блок</button>
      </div>
    </div>
    <div class="q-nav">
      <button class="btn btn-outline" data-action="bel-prev" ${sIndex === 0 ? "disabled" : ""}>${icon("arrow-left")} Назад</button>
      <div class="spacer"></div>
      ${nextBtn}
    </div>
    <p class="hint no-print">Прогресс сохраняется сам. Блок засчитывается, когда распределены все 10 баллов.</p>`;
}

function renderProfessionNavigator(uiState) {
  const sliders = uiState.navSliders || {
    peopleSystems: 50,
    creativeStruct: 50,
    stabilityRisk: 50,
    depthBreadth: 50,
  };
  const matches = matchProfessions(sliders).slice(0, 12);
  const topMatches = matches.slice(0, 6);
  const moreMatches = matches.slice(6);

  const renderProfCard = (p) => `<div class="nav-prof-card">
    <div class="row-between" style="gap:8px">
      <div class="small" style="font-weight:600">${escapeHTML(p.name)}</div>
      <span class="badge ${p.match >= 80 ? "badge-success" : "badge-primary"}">${p.match}%</span>
    </div>
    <div class="tiny muted" style="margin-top:2px">${escapeHTML(p.domain)}</div>
    <p class="tiny muted" style="margin-top:6px;margin-bottom:0">${escapeHTML(p.daily)}</p>
    <div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap">
      <a class="btn btn-outline btn-sm" href="${escapeHTML(hhSearchUrl(p.name))}" target="_blank" rel="noopener noreferrer">hh.ru</a>
      <a class="btn btn-ghost btn-sm" href="${escapeHTML(habrCareerUrl(p.name))}" target="_blank" rel="noopener noreferrer">Хабр Карьера</a>
    </div>
  </div>`;

  const sliderRow = (key, leftLabel, rightLabel, val) => `
    <label class="nav-slider-row">
      <div class="row-between tiny muted">
        <span>${escapeHTML(leftLabel)}</span>
        <span class="mono">${val}%</span>
        <span>${escapeHTML(rightLabel)}</span>
      </div>
      <input type="range" min="0" max="100" value="${val}" data-nav-slider="${key}">
    </label>`;

  return `<div class="bento fade" style="margin-top:14px">
    <div class="bento-tile bento-tile--muted bento-span-12">
      <div class="row-between" style="flex-wrap:wrap;gap:8px">
        <div>
          <h2 class="bento-h2">Навигатор профессий</h2>
          <p class="tiny muted" style="margin:2px 0 0">Подвиньте ползунки или заполните из своих тестов — ниже появятся подходящие роли.</p>
        </div>
        <button class="btn btn-primary btn-sm" data-action="nav-prefill">${icon("sparkles")} Из моих тестов</button>
      </div>
      <div class="nav-sliders-grid">
        ${sliderRow("peopleSystems", "Люди", "Системы и данные", sliders.peopleSystems)}
        ${sliderRow("creativeStruct", "Творчество", "Структура", sliders.creativeStruct)}
        ${sliderRow("stabilityRisk", "Стабильность", "Риск и динамика", sliders.stabilityRisk)}
        ${sliderRow("depthBreadth", "Глубина", "Координация", sliders.depthBreadth)}
      </div>
    </div>

    <div class="bento-tile bento-span-12" id="nav-results">
      <div class="eyebrow">Лучшие совпадения</div>
      <div class="nav-results-grid">${topMatches.map(renderProfCard).join("")}</div>
      ${
        moreMatches.length
          ? `<details class="bento-more">
              <summary>Показать ещё ${moreMatches.length} профессий</summary>
              <div class="nav-results-grid" style="margin-top:12px">${moreMatches.map(renderProfCard).join("")}</div>
            </details>`
          : ""
      }
    </div>
  </div>`;
}

export function renderMatrixTest(test, state, uiState) {
  const answers = state.answers[test.id] || {};
  const obj = answers.object;
  const act = answers.activity;
  const profs = obj && act ? test.professions[act]?.[obj] || [] : null;
  const mode = uiState.matrixMode || "matrix";

  const modeTabs = `<div class="track-tabs no-print" style="margin-bottom:16px" role="tablist">
    <button type="button" class="track-tab${mode === "matrix" ? " is-active" : ""}" data-action="matrix-mode" data-mode="matrix" aria-pressed="${mode === "matrix"}">Матрица 8×8</button>
    <button type="button" class="track-tab${mode === "navigator" ? " is-active" : ""}" data-action="matrix-mode" data-mode="navigator" data-spotlight="matrix-navigator" aria-pressed="${mode === "navigator"}">Навигатор со слайдерами и вакансиями</button>
  </div>`;

  if (mode === "navigator") {
    return `${renderBackHead(test)}
      ${modeTabs}
      ${renderProfessionNavigator(uiState)}`;
  }

  const objChips = test.objects
    .map(
      (item) =>
        `<button class="chip" data-action="matrix-obj" data-value="${escapeHTML(item)}" aria-pressed="${obj === item}">${escapeHTML(item)}</button>`,
    )
    .join("");

  const actChips = test.activities
    .map(
      (item) =>
        `<button class="chip" data-action="matrix-act" data-value="${escapeHTML(item)}" aria-pressed="${act === item}">${escapeHTML(item)}</button>`,
    )
    .join("");

  const resultBox = profs
    ? `<div class="matrix-result fade" aria-live="polite">
        <div class="row-between">
          <div>
            <div class="eyebrow">Ваш выбор</div>
            <h3 style="margin-top:4px">${escapeHTML(act)} · ${escapeHTML(obj)}</h3>
          </div>
          ${profs.length ? `<button class="btn btn-outline btn-sm" data-action="save-matrix" data-id="${escapeHTML(test.id)}">${icon("save")} Сохранить результат</button>` : ""}
        </div>
        ${profs.length ? `<div class="prof-list">${profs.map((p) => `<a class="prof prof-link" href="${escapeHTML(hhSearchUrl(p))}" target="_blank" rel="noopener noreferrer" title="Посмотреть вакансии на hh.ru">${escapeHTML(p)}</a>`).join("")}</div>` : '<p class="small muted" style="margin-top:12px">Для этого сочетания профессий нет — попробуйте другое.</p>'}
        <p class="small muted" style="margin-top:14px">Нажмите на любую профессию, чтобы посмотреть актуальные вакансии и зарплатные вилки на hh.ru.</p>
      </div>`
    : "";

  const tableHtml = uiState.showTable
    ? `<div style="margin-top:24px">
        <div class="row-between" style="margin-bottom:10px">
          <h3 style="font-size:14px">Полная матрица</h3>
          <button class="btn btn-ghost btn-sm" data-action="toggle-table">${icon("eye-off")} Скрыть таблицу</button>
        </div>
        <div class="table-scroll">
          <table class="matrix-table">
            <thead><tr><th scope="col">Вид деятельности</th>${test.objects.map((o) => `<th scope="col">${escapeHTML(o)}</th>`).join("")}</tr></thead>
            <tbody>
              ${test.activities
                .map(
                  (a) => `<tr>
                    <th scope="row">${escapeHTML(a)}</th>
                    ${test.objects
                      .map((o) => {
                        const cell = test.professions[a]?.[o] || [];
                        return `<td${a === act && o === obj ? ' class="hit"' : ""}>${cell.length ? cell.map(escapeHTML).join("<br>") : '<span class="muted">—</span>'}</td>`;
                      })
                      .join("")}
                  </tr>`,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>`
    : "";

  return `${renderBackHead(
    test,
    collapseBtn("btn-outline", `data-action="toggle-table" aria-expanded="${Boolean(uiState.showTable)}"`, uiState.showTable ? "Скрыть таблицу" : "Вся таблица", "table"),
  )}
    ${modeTabs}
    <p class="muted small" style="margin-bottom:22px">${escapeHTML(test.brief)}</p>

    <div class="card"><div class="card-content">
      <div class="card-title">1. С кем или с чем хотите работать?</div>
      <div class="card-desc">Объект труда</div>
      <div class="chips" style="margin-top:14px">${objChips}</div>
    </div></div>

    <div class="card" style="margin-top:14px"><div class="card-content">
      <div class="card-title">2. Чем хотите заниматься?</div>
      <div class="card-desc">Вид деятельности</div>
      <div class="chips" style="margin-top:14px">${actChips}</div>
    </div></div>

    ${resultBox}
    ${tableHtml}`;
}

export function renderTournamentTest(test, state) {
  const picks = (state.answers[test.id] && state.answers[test.id].picks) || [];
  const progress = tournamentProgress(picks, test.motives.length);
  const total = test.motives.length - 1;

  let body;
  if (progress.done) {
    body = `<div class="card fade"><div class="card-content">
      <div class="lead-box" style="background:var(--card);border-color:var(--primary)">
        <div class="eyebrow">Главный мотив</div>
        <h3 style="margin-top:6px;font-size:20px">${escapeHTML(test.motives[progress.winner])}</h3>
      </div>
      <div class="result-block" style="margin-top:22px">
        <h3>Ваши выборы по порядку</h3>
        <ol class="small muted" style="padding-left:20px;margin:0">
          ${picks.map((idx) => `<li style="margin-bottom:4px">${escapeHTML(test.motives[idx])}</li>`).join("")}
        </ol>
      </div>
      <p class="small muted" style="margin-top:18px">Даёт ли ваша профессия то, что для вас главное? Если нет — присмотритесь к другим.</p>
      <div class="row no-print" style="margin-top:18px;flex-wrap:wrap">
        <button class="btn btn-primary" data-action="save-tournament" data-id="${escapeHTML(test.id)}">${icon("save")} Сохранить результат</button>
        <button class="btn btn-ghost" data-action="motive-back">${icon("arrow-left")} Изменить последний выбор</button>
      </div>
    </div></div>`;
  } else {
    const [leftIdx, rightIdx] = progress.current;
    body = `<div class="card question-card fade" id="q-card" tabindex="-1">
      <div class="q-num">Раунд ${progress.round} из ${progress.totalRounds} · пара ${progress.index + 1} из ${progress.pairs.length}</div>
      <div class="q-text">Какой мотив для вас важнее?</div>
      <div class="options" role="group" aria-label="Выберите мотив">
        ${[leftIdx, rightIdx]
          .map(
            (mIdx, pos) => `<button class="option" data-action="motive-pick" data-value="${mIdx}">
              <span class="kbd" aria-hidden="true">${pos + 1}</span>
              <span class="option-text">${escapeHTML(test.motives[mIdx])}</span>
            </button>`,
          )
          .join("")}
      </div>
      <div class="row" style="margin-top:20px">
        <button class="btn btn-ghost btn-sm" data-action="motive-back" ${picks.length === 0 ? "disabled" : ""}>${icon("arrow-left")} Назад</button>
        <span class="tiny muted" style="margin-left:auto">Выбрано пар: ${picks.length} из ${total}</span>
      </div>
    </div>`;
  }

  return `${renderBackHead(
    test,
    collapseBtn("btn-ghost", `data-action="reset-test" data-id="${escapeHTML(test.id)}"`, "Сбросить", "rotate-ccw"),
  )}
    <div class="q-progress">
      <span class="q-counter">${picks.length} / ${total}</span>
      ${renderProgress(picks.length, total)}
      <span class="q-counter">${pct(picks.length, total)}%</span>
    </div>
    ${body}
    <p class="hint no-print">Каждый выбор сужает круг, пока не останется один главный мотив.<span class="kbd-hint"> Клавиши <b>1</b>/<b>2</b> — выбор, <b>←</b> — отмена.</span></p>`;
}

export function renderReflectionTest(test, state) {
  const text = (state.notes && state.notes[test.id]) || "";
  return `${renderBackHead(test)}
    <p class="muted small" style="margin-bottom:20px">${escapeHTML(test.brief)}</p>
    <div class="card"><div class="card-content">
      <div class="card-title">Подумайте над понятием «призвание»</div>
      <div class="card-desc" style="margin-bottom:14px">Что для вас значит «призвание»? Как его найти и что вас зовёт?</div>
      <div class="stack">
        <div class="small muted">Представьте образ того, что зовёт именно вас:</div>
        <ul class="small muted" style="margin:0;padding-left:20px">
          <li>Где это находится?</li>
          <li>На что или на кого это похоже?</li>
          <li>Какое время года и суток?</li>
          <li>Какие звуки и запахи вокруг?</li>
          <li>Что вы чувствуете?</li>
        </ul>
      </div>
      <label for="note" class="small" style="display:block;margin-top:16px;font-weight:500">Ваш образ</label>
      <textarea id="note" data-note="${escapeHTML(test.id)}" maxlength="${MAX_NOTE_LEN}" placeholder="Опишите, что видите и чувствуете…" style="margin-top:6px">${escapeHTML(text)}</textarea>
      <div class="row-between" style="margin-top:12px">
        <span class="tiny muted" id="note-status">${text ? "Сохранено автоматически" : "Сохраняется автоматически"}</span>
        <button class="btn btn-outline btn-sm" data-action="save-note" data-id="${escapeHTML(test.id)}">${icon("save")} Сохранить в результаты</button>
      </div>
    </div></div>`;
}

export function renderTestView(test, state, uiState = {}) {
  const input = getTestInput(state, test);
  const done = answeredCount(test, input);
  if (uiState.showIntro && done === 0 && test.kind !== "matrix") {
    return renderTestIntro(test);
  }
  if (test.kind === "matrix") return renderMatrixTest(test, state, uiState);
  if (test.kind === "points") return renderBelbinTest(test, state, uiState);
  if (test.kind === "tournament") return renderTournamentTest(test, state);
  if (test.kind === "reflection") return renderReflectionTest(test, state);
  if (test.kind === "swipe") return renderSwipeTest(test, state, uiState);
  return renderQuestionsTest(test, state, uiState);
}

export const renderTest = renderTestView;
