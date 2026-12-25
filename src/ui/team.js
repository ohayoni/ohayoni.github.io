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
        <p class="small muted">Роли, конфликты и ритмы команды локально в браузере.</p>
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
            <div class="bento-tile bento-tile--muted bento-span-4">
              <div class="eyebrow mono">01</div>
              <h2 class="bento-h2">Экспорт у коллег</h2>
              <p class="small muted" style="margin:0">Настройки → «Экспорт JSON».</p>
            </div>
            <div class="bento-tile bento-tile--muted bento-span-4">
              <div class="eyebrow mono">02</div>
              <h2 class="bento-h2">Загрузка сюда</h2>
              <p class="small muted" style="margin:0">Выберите несколько файлов сразу.</p>
            </div>
            <div class="bento-tile bento-tile--muted bento-span-4">
              <div class="eyebrow mono">03</div>
              <h2 class="bento-h2">Карта команды</h2>
              <p class="small muted" style="margin:0">Пробелы по ролям, конфликты и ритмы.</p>
            </div>
            <div class="bento-tile bento-span-12">
              <div class="row-between" style="flex-wrap:wrap;gap:12px">
                <div>
                  <div class="small" style="font-weight:600">Посмотреть на примере</div>
                  <p class="tiny muted" style="margin:2px 0 0">Демо-команда из 5 человек.</p>
                </div>
                <div class="wrap">
                  <button class="btn btn-primary btn-sm" data-action="team-demo">Открыть демо</button>
                  <button class="btn btn-outline btn-sm" data-action="team-import">${icon("upload")} Загрузить JSON</button>
                </div>
              </div>
            </div>
          </div>`
        : `<div class="bento fade">
            <div class="bento-tile bento-tile--muted bento-span-4">
              <div class="eyebrow">Участники</div>
              <div class="bento-kpi-num">${teamMembers.length}</div>
            </div>
            <div class="bento-tile bento-tile--muted bento-span-4">
              <div class="eyebrow">Закрыто ролей Белбина</div>
              <div class="bento-kpi-num">${coveredCount} <span class="tiny muted">/ ${BELBIN_ROLES_LIST.length}</span></div>
            </div>
            <div class="bento-tile bento-tile--muted bento-span-4">
              <div class="eyebrow">Не хватает ролей</div>
              <div class="bento-kpi-num">${analysis.missingRoles.length}</div>
            </div>

            <div class="bento-tile bento-span-7">
              <h2 class="bento-h2">Выводы</h2>
              ${
                analysis.insights.length
                  ? `<ul class="bento-list">${analysis.insights.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}</ul>`
                  : '<p class="small muted" style="margin:0">Добавьте минимум 2 человек для анализа.</p>'
              }
            </div>

            <div class="bento-tile bento-tile--muted bento-span-5">
              ${thomasChips ? `<div><div class="eyebrow" style="margin-bottom:6px">Конфликты</div><div class="prof-list">${thomasChips}</div></div>` : ""}
              ${bioChips ? `<div><div class="eyebrow" style="margin-bottom:6px">Ритмы дня</div><div class="prof-list">${bioChips}</div></div>` : ""}
            </div>

            <div class="bento-tile bento-span-12">
              <div>
                <h2 class="bento-h2">Роли по Белбину</h2>
                <p class="tiny muted" style="margin:2px 0 0">Пунктиром отмечены незакрытые роли.</p>
              </div>
              <div class="team-roles-grid">${roleGrid}</div>
            </div>

            <div class="bento-tile bento-tile--muted bento-span-12">
              <h2 class="bento-h2">Состав</h2>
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
