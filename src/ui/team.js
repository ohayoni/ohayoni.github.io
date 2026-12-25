import { analyzeTeam, BELBIN_ROLES_LIST } from "../core/profile-engine.js";
import { escapeHTML, icon } from "../utils.js";

export function renderTeam(teamMembers = []) {
  const analysis = analyzeTeam(teamMembers);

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
      <div class="tiny muted" style="margin-top:6px">${people.length ? escapeHTML(people.join(", ")) : "Нет выраженного носителя"}</div>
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

  return `<div class="back-row no-print"><button class="btn btn-ghost btn-sm" data-action="open-profile">${icon("arrow-left")} К сводному профилю</button></div>
    <div class="row-between" style="margin-bottom:14px;flex-wrap:wrap;gap:10px">
      <div>
        <h1 style="font-size:24px">Кабинет команды</h1>
        <p class="small muted" style="margin-top:4px">Загрузите экспортированные JSON-файлы участников (локально в браузере), чтобы увидеть карту ролей Белбина, стиль конфликтов и хронотипы.</p>
      </div>
      <div class="wrap no-print">
        <button class="btn btn-primary btn-sm" data-action="team-import">${icon("upload")} Загрузить JSON участников</button>
        <input type="file" accept="application/json,.json" id="team-import-files" multiple hidden>
        <button class="btn btn-outline btn-sm" data-action="team-add-self">${icon("users")} Добавить мой профиль</button>
        <button class="btn btn-ghost btn-sm" data-action="team-demo">Демо-команда</button>
        ${teamMembers.length ? `<button class="btn btn-ghost btn-sm" data-action="team-clear">${icon("trash-2")} Очистить</button>` : ""}
      </div>
    </div>

    ${
      teamMembers.length === 0
        ? `<div class="card card-secondary"><div class="empty">
            <div class="empty-title">Пока нет участников</div>
            <p class="small muted empty-desc">Попросите коллег нажать «Экспорт JSON» в разделе «Настройки» и перетащите/выберите сразу несколько файлов. Можно также загрузить демо-команду, чтобы посмотреть формат отчёта.</p>
          </div></div>`
        : `<section class="card fade">
            <div class="card-header">
              <div class="card-title">Состав команды (${teamMembers.length})</div>
            </div>
            <div class="card-content">
              <div class="table-scroll">
                <table class="matrix-table">
                  <thead><tr><th>Участник</th><th>Белбин</th><th>Томас</th><th>Биовремя</th><th>Холланд</th><th class="no-print"></th></tr></thead>
                  <tbody>${memberRows}</tbody>
                </table>
              </div>
            </div>
          </section>

          <section class="card fade" style="margin-top:16px">
            <div class="card-header">
              <div class="card-title">Карта ролей по Белбину</div>
              <div class="card-desc">Показывает, какие роли закрыты, где есть переизбыток и каких функций не хватает команде.</div>
            </div>
            <div class="card-content">
              <div class="team-roles-grid">${roleGrid}</div>
            </div>
          </section>

          <section class="card card-secondary fade" style="margin-top:16px">
            <div class="card-header">
              <div class="card-title">Выводы и рекомендации для тимлида</div>
            </div>
            <div class="card-content stack">
              ${analysis.insights.length ? `<ul class="small" style="margin:0;padding-left:18px">${analysis.insights.map((s) => `<li style="margin-bottom:6px">${escapeHTML(s)}</li>`).join("")}</ul>` : '<p class="small muted">Добавьте минимум 2 участников для анализа баланса.</p>'}
              ${thomasChips ? `<div><div class="eyebrow" style="margin-bottom:6px">Стили конфликтов (Томас)</div><div class="prof-list">${thomasChips}</div></div>` : ""}
              ${bioChips ? `<div><div class="eyebrow" style="margin-bottom:6px">Хронотипы (Биовремя)</div><div class="prof-list">${bioChips}</div></div>` : ""}
            </div>
          </section>`
    }`;
}
