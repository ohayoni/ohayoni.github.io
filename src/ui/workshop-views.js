import {
  EXPERIMENT_CHECKS,
  SKILLS,
  isWorkshopReady,
  workshopAnsweredSteps,
  workshopTotalSteps,
} from "../data/workshop-shared.js";
import { getLeadText, latestByTest, suggestSkillsFromState } from "../core/profile-engine.js";
import { $, escapeHTML, icon } from "../utils.js";
import { renderBackHead } from "./shell.js";

function renderWorkshopHints(test, state) {
  const suggested = suggestSkillsFromState(state);
  const latest = latestByTest(state.results);
  const holland = getLeadText(latest.holland);
  const motive = getLeadText(latest.motives);
  if (!suggested.length && !holland && !motive) return "";

  const canApplySkills = ["hybrid", "golden-zone", "t-shaped"].includes(test.workshop);
  const hintChips = suggested.length
    ? `<div class="chips" style="margin-top:8px">${suggested
        .map((s) => `<span class="prof">${escapeHTML(s)}</span>`)
        .join("")}</div>`
    : "";

  return `<div class="card card-secondary fade" style="margin-bottom:14px">
    <div class="card-content">
      <div class="row-between" style="flex-wrap:wrap;gap:8px">
        <div>
          <div class="eyebrow">Из ваших пройденных тестов</div>
          <div class="small muted" style="margin-top:2px">
            ${holland ? `Профтип: <b>${escapeHTML(holland)}</b>` : ""}
            ${holland && motive ? " · " : ""}
            ${motive ? `Главный мотив: <b>${escapeHTML(motive)}</b>` : ""}
          </div>
        </div>
        ${
          canApplySkills && suggested.length
            ? `<button class="btn btn-outline btn-sm" data-action="ws-autofill" data-spotlight="ws-autofill" data-id="${escapeHTML(test.id)}">${icon("sparkles")} Подставить навыки</button>`
            : ""
        }
      </div>
      ${hintChips}
    </div>
  </div>`;
}

function inputField(test, data, key, label, placeholder = "", type = "text") {
  return `<label class="ws-field"><span>${escapeHTML(label)}</span><input class="ws-input" type="${type}" data-ws-field="${key}" data-id="${escapeHTML(test.id)}" value="${escapeHTML(data[key] || "")}" placeholder="${escapeHTML(placeholder)}" maxlength="${type === "date" ? 10 : 500}" /></label>`;
}

function textareaField(test, data, key, label, placeholder = "") {
  return `<label class="ws-field"><span>${escapeHTML(label)}</span><textarea class="ws-textarea" data-ws-field="${key}" data-id="${escapeHTML(test.id)}" maxlength="2000" placeholder="${escapeHTML(placeholder)}">${escapeHTML(data[key] || "")}</textarea></label>`;
}

function chipPicker(test, data, key, preset, note = "") {
  const selected = Array.isArray(data[key]) ? data[key] : [];
  const all = [...new Set([...(preset || []), ...selected])];
  return `${note ? `<p class="ws-note">${escapeHTML(note)}</p>` : ""}<div class="chips ws-tags">${all
    .map(
      (item) =>
        `<button type="button" class="chip ${selected.includes(item) ? "sel" : ""}" data-action="ws-toggle" data-id="${escapeHTML(test.id)}" data-key="${key}" data-value="${escapeHTML(item)}" aria-pressed="${selected.includes(item)}">${escapeHTML(item)}</button>`,
    )
    .join("")}</div>`;
}

function selectField(test, data, key, label, options, placeholder = "Выберите вариант") {
  return `<label class="ws-field"><span>${escapeHTML(label)}</span><select class="ws-input" data-ws-field="${key}" data-id="${escapeHTML(test.id)}"><option value="">${escapeHTML(placeholder)}</option>${options
    .map(
      (opt) =>
        `<option value="${escapeHTML(opt)}" ${data[key] === opt ? "selected" : ""}>${escapeHTML(opt)}</option>`,
    )
    .join("")}</select></label>`;
}

function stepCard(title, desc, body) {
  return `<section class="card ws-card"><div class="card-header"><div class="card-title">${title}</div><div class="card-desc">${desc}</div></div><div class="card-content">${body}</div></section>`;
}

export function renderWorkshopPreview(test, data = {}) {
  if (test.workshop === "hybrid") {
    const skills = data.skills || [];
    const pairTitle =
      data.skillA && data.skillB && data.skillA !== data.skillB
        ? `${data.skillA} + ${data.skillB}`
        : "Выберите два разных навыка";
    const formula =
      data.product &&
      data.audience &&
      data.outcome &&
      data.skillA &&
      data.skillB &&
      data.skillA !== data.skillB
        ? `Я делаю ${data.product} с помощью ${data.skillA} + ${data.skillB} для ${data.audience}, чтобы ${data.outcome}.`
        : "Здесь появится формула гибридной профессии, когда вы заполните поля ниже.";
    return `<div class="ws-preview-head"><span class="eyebrow">Черновик результата</span><span class="badge">${skills.length} навыков · ${Math.max(0, (skills.length * (skills.length - 1)) / 2)} пар</span></div><h3>${escapeHTML(pairTitle)}</h3><p>${escapeHTML(formula)}</p>`;
  }

  if (test.workshop === "golden-zone") {
    const likes = data.likes || [];
    const paid = data.paid || [];
    const strengths = data.strengths || [];
    const all = likes.filter((x) => paid.includes(x) && strengths.includes(x));
    const intersect = (a, b) => a.filter((x) => b.includes(x));
    const partialCount =
      intersect(likes, paid).length +
      intersect(likes, strengths).length +
      intersect(paid, strengths).length;
    return `<div class="ws-preview-head"><span class="eyebrow">Пересечение кругов</span><span class="badge">${all.length} в золотой зоне</span></div>
      ${
        all.length
          ? `<div class="prof-list">${all.map((x) => `<span class="prof">${escapeHTML(x)}</span>`).join("")}</div><p>Это первые гипотезы для проверки, а не автоматический выбор профессии.</p>`
          : `<p>${partialCount ? "Есть частичные пересечения. Попробуйте проверить направление, которое одновременно нравится и востребовано, либо востребовано и опирается на ваши сильные стороны." : "Пока пересечения не появились. Отметьте хотя бы по одному пункту в каждом круге и используйте одинаковые формулировки для совпадающих навыков."}</p>`
      }`;
  }

  if (test.workshop === "t-shaped") {
    const deep = data.deepAreas || [];
    const breadth = data.breadth || [];
    const ratings = deep
      .map((item) => Number(data.depthRatings && data.depthRatings[item]) || 0)
      .filter(Boolean);
    const avg = ratings.length
      ? ratings.reduce((sum, n) => sum + n, 0) / ratings.length
      : 0;
    return `<div class="ws-preview-head"><span class="eyebrow">Эскиз профиля</span><span class="badge">${deep.length} области глубины · ${breadth.length} смежных навыка</span></div>
      <div class="ws-t-shape" aria-label="Схема T-shaped">
        <div class="ws-t-bar">${deep.length ? deep.map(escapeHTML).join(" / ") : "Глубокая область"}</div>
        <div class="ws-t-stem"></div>
        <div class="ws-t-breadth">${breadth.length ? breadth.map(escapeHTML).join(" · ") : "Смежные навыки"}</div>
      </div>
      <p>Самооценка глубины: ${avg ? avg.toFixed(1) + " из 5" : "оцените выбранную область"}.</p>`;
  }

  if (test.workshop === "pitch") {
    const ready =
      data.role &&
      data.skill1 &&
      data.skill2 &&
      data.audience &&
      data.outcome &&
      data.example &&
      data.metric;
    const text = ready
      ? `Я не просто ${data.role}. Я использую ${data.skill1} и ${data.skill2}, чтобы ${data.outcome} для ${data.audience}. Например, ${data.example}. Результат: ${data.metric}.`
      : "Заполните форму: питч соберётся здесь автоматически. Используйте реальные проекты и метрики — не придумывайте цифры.";
    return `<div class="ws-preview-head"><span class="eyebrow">Ваш питч</span><span class="badge">${ready ? "Черновик готов" : "Заполняется автоматически"}</span></div><p class="ws-pitch">${escapeHTML(text)}</p>`;
  }

  if (test.workshop === "experiment") {
    return `<div class="ws-preview-head"><span class="eyebrow">План проверки</span><span class="badge">Подтверждено ${(data.checks || []).length} из 3</span></div>
      <div class="ws-timeline">
        <div><b>День 1</b><span>Уточнить аудиторию и проблему</span></div>
        <div><b>Дни 2–3</b><span>Проверить спрос и поговорить с людьми</span></div>
        <div><b>Дни 4–5</b><span>Создать минимальный пример работы</span></div>
        <div><b>День 6</b><span>Собрать обратную связь</span></div>
        <div><b>День 7</b><span>Сравнить результаты с критерием успеха</span></div>
      </div>
      ${data.metric ? `<p><b>Критерий успеха:</b> ${escapeHTML(data.metric)}</p>` : "<p>Определите измеримый критерий успеха — без него трудно понять, сработала ли идея.</p>"}`;
  }

  return "<p>Заполните упражнение, чтобы увидеть результат.</p>";
}

export function updateWorkshopPreview(test, state) {
  const preview = $("#ws-live-preview");
  if (!preview || !test || test.kind !== "workshop") return;
  const data = state.answers[test.id] || {};
  preview.innerHTML = renderWorkshopPreview(test, data);
  const readiness = $("#ws-readiness");
  if (readiness) {
    readiness.textContent = isWorkshopReady(test.workshop, data)
      ? "Обязательные поля заполнены — можно сохранить результат."
      : `Заполнено этапов: ${workshopAnsweredSteps(test.workshop, data)} из ${workshopTotalSteps(test.workshop)}. Результат сохранится после заполнения обязательных полей.`;
  }
}

export function renderWorkshopView(test, state) {
  const data = state.answers[test.id] || {};
  let body = "";

  if (test.workshop === "hybrid") {
    const skills = data.skills || [];
    body = `${stepCard(
      "1. Соберите набор навыков",
      "В презентации предлагается выписать 7–10 увлечений и навыков. Для упражнения можно начать с двух, но широкая подборка даст больше сочетаний.",
      `${chipPicker(test, data, "skills", SKILLS)}
       <div class="ws-add-row">${inputField(test, data, "customDraft", "Свой навык", "Например, музыкальный продакшн")}<button class="btn btn-outline" data-action="ws-add-skill" data-id="${escapeHTML(test.id)}">Добавить</button></div>
       <p class="ws-note">Выбрано: ${skills.length}. Возможных пар: ${(skills.length * (skills.length - 1)) / 2}.</p>`,
    )}
    ${stepCard(
      "2. Выберите два навыка",
      "Подбирайте сочетание, которое кажется неожиданным, но может дать практическую ценность.",
      `<div class="ws-fields-2">${selectField(test, data, "skillA", "Навык № 1", skills, "Выберите навык")}${selectField(test, data, "skillB", "Навык № 2", skills, "Выберите другой навык")}</div>
       <div class="ws-fields-2">${inputField(test, data, "product", "Что вы создаёте?", "Продукт, сервис или решение")}${inputField(test, data, "audience", "Для кого?", "Конкретная аудитория")}</div>
       ${inputField(test, data, "outcome", "Какой результат получает аудитория?", "Что станет лучше, быстрее или проще")}`,
    )}
    ${stepCard(
      "3. Черновик гибридной профессии",
      "Формула из презентации: продукт + сочетание навыков + аудитория + результат.",
      `<div id="ws-live-preview" class="ws-preview">${renderWorkshopPreview(test, data)}</div>`,
    )}`;
  } else if (test.workshop === "golden-zone") {
    body = `${stepCard(
      "1. Что вам нравится?",
      "Выберите занятия, к которым хочется возвращаться даже без внешнего давления.",
      chipPicker(test, data, "likes", SKILLS),
    )}
    ${stepCard(
      "2. За что платят?",
      "Отметьте направления, где вы видите реальные задачи, роли или продукты, за которые платят.",
      chipPicker(test, data, "paid", SKILLS),
    )}
    ${stepCard(
      "3. В чём вы хороши?",
      "Отметьте способности, которые уже проявляются в работе, учёбе, личных проектах или обратной связи.",
      chipPicker(test, data, "strengths", SKILLS),
    )}
    ${stepCard(
      "4. Пересечение",
      "Совпадение считается по одинаковым выбранным формулировкам. Если полного пересечения пока нет, это не провал — это повод проверить близкие сочетания.",
      `<div id="ws-live-preview" class="ws-preview">${renderWorkshopPreview(test, data)}</div>`,
    )}`;
  } else if (test.workshop === "t-shaped") {
    const ratings = data.depthRatings || {};
    const deep = data.deepAreas || [];
    const levels = [
      "первое знакомство",
      "базовые задачи",
      "самостоятельная работа",
      "уверенный уровень",
      "экспертная глубина",
    ];
    const ratingList = deep.length
      ? `<div class="ws-rating-list">${deep
          .map(
            (area) => `<label class="ws-rating-row"><span>${escapeHTML(area)}</span><select class="ws-input" data-ws-nested="depthRatings" data-ws-nested-key="${escapeHTML(area)}" data-id="${escapeHTML(test.id)}" aria-label="Глубина навыка ${escapeHTML(area)}">${[1, 2, 3, 4, 5]
              .map(
                (n) =>
                  `<option value="${n}" ${Number(ratings[area] || 3) === n ? "selected" : ""}>${n} — ${levels[n - 1]}</option>`,
              )
              .join("")}</select></label>`,
          )
          .join("")}</div>`
      : '<p class="ws-note">После выбора области здесь появится оценка глубины.</p>';

    body = `${stepCard(
      "1. Вертикаль — глубина",
      "Выберите не более двух областей, в которых хотите стать специалистом. Оцените текущую глубину по шкале от 1 до 5.",
      `${chipPicker(test, data, "deepAreas", SKILLS, "Максимум две области — это фокус, а не запрет развивать другие навыки.")}${ratingList}`,
    )}
    ${stepCard(
      "2. Горизонталь — смежные навыки",
      "Выберите навыки, которые помогают видеть связи и интегрировать работу разных областей. Для T-shaped профиля стоит указать минимум два.",
      chipPicker(test, data, "breadth", SKILLS),
    )}
    ${stepCard(
      "3. Визуализация профиля",
      "Схема обновляется по мере заполнения. Оценка субъективная: подтверждайте глубину реальными кейсами и обратной связью.",
      `<div id="ws-live-preview" class="ws-preview">${renderWorkshopPreview(test, data)}</div>`,
    )}`;
  } else if (test.workshop === "pitch") {
    body = `${stepCard(
      "1. Назовите профессиональную основу",
      "Не перечисляйте все свои навыки — начните с понятной роли, затем покажите, чем её усиливает сочетание дисциплин.",
      `${inputField(test, data, "role", "Основная роль", "Например, дизайнер")}
       <div class="ws-fields-2">${inputField(test, data, "skill1", "Дисциплина или навык № 1", "Например, социологические исследования")}${inputField(test, data, "skill2", "Дисциплина или навык № 2", "Например, маркетинговая аналитика")}</div>
       <div class="ws-fields-2">${inputField(test, data, "audience", "Для кого работаете?", "Аудитория, команда или бизнес")}${inputField(test, data, "outcome", "Какой результат создаёте?", "Результат, а не набор компетенций")}</div>`,
    )}
    ${stepCard(
      "2. Докажите ценность",
      "В презентации гибридность предлагается продавать через результат. Используйте настоящий проект; если цифры ещё нет, укажите измерение, которое предстоит провести.",
      `${textareaField(test, data, "example", "Пример работы", "В проекте я проанализировал…, сравнил…, протестировал…")}${inputField(test, data, "metric", "Эффект или метрика", "Например, конверсия выросла на X% — только если это подтверждено")}`,
    )}
    ${stepCard(
      "3. Черновик питча",
      "Текст можно отредактировать после генерации. Не используйте неподтверждённые цифры или результаты.",
      `<div id="ws-live-preview" class="ws-preview">${renderWorkshopPreview(test, data)}</div>`,
    )}`;
  } else if (test.workshop === "experiment") {
    const checks = data.checks || [];
    body = `${stepCard(
      "1. Что именно хотите проверить?",
      "Сформулируйте гипотезу узко: конкретная роль, тип задач или сочетание навыков.",
      `${inputField(test, data, "hypothesis", "Гипотеза", "Например, сочетание аналитики и дизайна подходит для задач продуктовых исследований")}
       <div class="ws-fields-2">${inputField(test, data, "audience", "С кем проверяете?", "Люди из профессии или потенциальные пользователи")}${inputField(test, data, "problem", "Какая проблема или задача?", "Что у аудитории не получается сейчас")}</div>`,
    )}
    ${stepCard(
      "2. Минимальный тест",
      "Выберите действие, которое можно выполнить без долгого обучения, крупных вложений или увольнения.",
      `${textareaField(test, data, "experiment", "Эксперимент", "Например, сделать один мини-кейс и показать его трём представителям аудитории")}${inputField(test, data, "metric", "Критерий успеха", "Что должно произойти, чтобы вы продолжили? Укажите число или наблюдаемое действие")}`,
    )}
    ${stepCard(
      "3. Какие доказательства уже есть?",
      "Отмечайте только выполненные проверки. Это счётчик собранных доказательств, а не оценка вашей пригодности к профессии.",
      `<div class="ws-check-list">${EXPERIMENT_CHECKS.map(
        (item) =>
          `<label class="ws-check-row"><input type="checkbox" data-action="ws-toggle-check" data-id="${escapeHTML(test.id)}" data-value="${item.key}" ${checks.includes(item.key) ? "checked" : ""}><span>${escapeHTML(item.label)}</span></label>`,
      ).join("")}</div>
       <div id="ws-live-preview" class="ws-preview" style="margin-top:18px">${renderWorkshopPreview(test, data)}</div>`,
    )}
    <p class="ws-note">План на 7 дней — практическое дополнение к презентации, а не научно валидированный карьерный тест.</p>`;
  }

  const ready = isWorkshopReady(test.workshop, data);
  const saveCard = `<div class="card ws-save-card"><div class="card-content"><div class="row-between ws-save-row">
    <div>
      <b>Зафиксировать результат</b>
      <p id="ws-readiness" class="small muted">${ready ? "Обязательные поля заполнены — можно сохранить результат." : `Заполнено этапов: ${workshopAnsweredSteps(test.workshop, data)} из ${workshopTotalSteps(test.workshop)}. Ответы сохраняются в этом браузере.`}</p>
    </div>
    <button class="btn btn-primary" data-action="ws-save" data-id="${escapeHTML(test.id)}">${icon("save")} Сохранить результат</button>
  </div></div></div>`;

  return `${renderBackHead(test, '<span class="badge">Практическое упражнение</span>')}
    <p class="ws-intro">${escapeHTML(test.brief)} Заполненные поля автоматически сохраняются на этом устройстве. Практики помогают сформулировать гипотезы, но сами по себе не подтверждают профессиональную пригодность или рыночный спрос.</p>
    ${renderWorkshopHints(test, state)}
    <div class="ws-stack">${body}</div>
    ${saveCard}`;
}

export const renderWorkshop = renderWorkshopView;
