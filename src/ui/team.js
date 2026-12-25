import { analyzeTeam, BELBIN_ROLES_LIST } from "../core/profile-engine.js";
import { escapeHTML, icon } from "../utils.js";

export function renderTeam(teamMembers = []) {
  const analysis = analyzeTeam(teamMembers);
  const coveredCount = BELBIN_ROLES_LIST.length - analysis.missingRoles.length;

  const memberRows = teamMembers
    .map(
      (m, idx) => `<tr>
        <td><b>${escapeHTML(m.name)}</b></td>
        <td>${escapeHTML(m.belbin || "—")}</td>
        <td>${escapeHTML(m.thomas || "—")}</td>
        <td>${escapeHTML(m.biotime || "—")}</td>
        <td>${escapeHTML(m.holland || "—")}</td>
        <td class="no-print"><button class="btn btn-ghost btn-sm" data-action="team-remove" data-index="${idx}" aria-label="Удалить">${icon("trash-2")}</button></td>
      </tr>`,
    )
    .join("");

  const roleGrid = BELBIN_ROLES_LIST.map((role) => {
    const people = analysis.roleCoverage[role] || [];
    const status =
      people.length === 0
        ? "is-missing"
        : people.length >= 3
          ? "is-over"
          : "is-ok";
    return `<div class="team-role-card ${status}">
      <div class="row-between">
        <span class="small" style="font-weight:600">${escapeHTML(role)}</span>
        <span class="badge ${people.length === 0 ? "badge-warning" : people.length >= 3 ? "badge-primary" : "badge-success"}">${people.length}</span>
      </div>
      <div class="tiny muted" style="margin-top:4px">${people.length ? escapeHTML(people.join(", ")) : "Не закрыта"}</div>
    </div>`;
  }).join("");

  const thomasChips = Object.entries(analysis.thomasCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `<span class="prof">${escapeHTML(k)}: ${v}</span>`)
    .join("");

  const bioChips = Object.entries(analysis.bioCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `<span class="prof">${escapeHTML(k)}: ${v}</span>`)
    .join("");

  return `<div class="back-row no-print"><button class="btn btn-ghost btn-sm" data-action="open-profile">${icon("arrow-left")} К профилю</button></div>
    <div class="row-between page-head" style="flex-wrap:wrap;gap:12px">
      <div>
        <h1>Кабинет команды</h1>
        <p class="small muted">Карта ролей, конфликтов и ритмов вашей команды. Всё локально в браузере.</p>
      </div>
      <div class="wrap no-print">
        <button class="btn btn-primary btn-sm" data-action="team-import">${icon("upload")} Загрузить JSON</button>
        <input type="file" accept="application/json,.json" id="team-import-files" multiple hidden>
        <button class="btn btn-outline btn-sm" data-action="team-add-self">${icon("users")} Добавить себя</button>
        <button class="btn btn-ghost btn-sm" data-action="team-demo">Демо-команда</button>
        ${teamMembers.length ? `<button class="btn btn-ghost btn-sm" data-action="team-clear">${icon("trash-2")} Очистить</button>` : ""}
      </div>
    </div>

    ${
      teamMembers.length === 0
        ? `<div class="bento fade">
            <div class="bento-tile bento-span-4">
              <span class="bento-step-num">1</span>
              <h2 class="bento-h2">Соберите файлы</h2>
              <p class="small muted" style="margin:0">Коллеги нажимают «Экспорт JSON» в разделе «Настройки».</p>
            </div>
            <div class="bento-tile bento-span-4">
              <span class="bento-step-num">2</span>
              <h2 class="bento-h2">Загрузите сюда</h2>
              <p class="small muted" style="margin:0">Выберите сразу несколько файлов — они никуда не отправляются.</p>
            </div>
            <div class="bento-tile bento-span-4">
              <span class="bento-step-num">3</span>
              <h2 class="bento-h2">Увидите баланс</h2>
              <p class="small muted" style="margin:0">Каких ролей не хватает, как решаете споры и когда пик энергии.</p>
            </div>
            <div class="bento-tile bento-tile--accent bento-span-12">
              <div class="row-between" style="flex-wrap:wrap;gap:12px">
                <div>
                  <div class="small" style="font-weight:600">Хотите сначала просто посмотреть, как это выглядит?</div>
                  <p class="tiny muted" style="margin:2px 0 0">Загрузите готовую демо-команду из 5 человек в один клик.</p>
                </div>
                <div class="wrap">
                  <button class="btn btn-primary btn-sm" data-action="team-demo">Открыть демо-команду</button>
                  <button class="btn btn-outline btn-sm" data-action="team-import">${icon("upload")} Загрузить свои JSON</button>
                </div>
              </div>
            </div>
          </div>`
        : `<div class="bento fade">
            <div class="bento-tile bento-span-4">
              <div class="eyebrow">Участников</div>
              <div class="bento-kpi-num">${teamMembers.length}</div>
            </div>
            <div class="bento-tile bento-tile--ok bento-span-4">
              <div class="eyebrow">Закрыто ролей Белбина</div>
              <div class="bento-kpi-num">${coveredCount} <span class="tiny muted">/ ${BELBIN_ROLES_LIST.length}</span></div>
            </div>
            <div class="bento-tile bento-tile--warn bento-span-4">
              <div class="eyebrow">Не хватает ролей</div>
              <div class="bento-kpi-num">${analysis.missingRoles.length}</div>
            </div>

            <div class="bento-tile bento-span-7">
              <h2 class="bento-h2">Главное для тимлида</h2>
              ${
                analysis.insights.length
                  ? `<ul class="bento-list">${analysis.insights.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}</ul>`
                  : '<p class="small muted" style="margin:0">Добавьте минимум 2 человек для анализа баланса.</p>'
              }
            </div>

            <div class="bento-tile bento-tile--muted bento-span-5">
              ${thomasChips ? `<div><div class="eyebrow" style="margin-bottom:6px">Стили конфликтов</div><div class="prof-list">${thomasChips}</div></div>` : ""}
              ${bioChips ? `<div><div class="eyebrow" style="margin-bottom:6px">Ритмы дня</div><div class="prof-list">${bioChips}</div></div>` : ""}
            </div>

            <div class="bento-tile bento-span-12">
              <div>
                <h2 class="bento-h2">Карта ролей по Белбину</h2>
                <p class="tiny muted" style="margin:2px 0 0">Пунктиром отмечены роли, которых в команде пока нет.</p>
              </div>
              <div class="team-roles-grid">${roleGrid}</div>
            </div>

            <div class="bento-tile bento-span-12">
              <h2 class="bento-h2">Состав команды</h2>
              <div class="table-scroll">
                <table class="matrix-table">
                  <thead><tr><th>Имя</th><th>Белбин</th><th>Томас</th><th>Биовремя</th><th>Холланд</th><th class="no-print"></th></tr></thead>
                  <tbody>${memberRows}</tbody>
                </table>
              </div>
            </div>
          </div>`
    }`;
}
