import {
  compareTwoProfiles,
  decodeCompareProfile,
  encodeCompareProfile,
  getLeadText,
  latestByTest,
} from "../core/profile-engine.js";
import { escapeHTML, icon } from "../utils.js";

function mySlice(state, name = "Вы") {
  const latest = latestByTest(state.results);
  return {
    name,
    holland: getLeadText(latest.holland),
    belbin: getLeadText(latest.belbin),
    thomas: getLeadText(latest.thomas),
    biotime: getLeadText(latest.biotime),
    criticism: getLeadText(latest.criticism),
    temperament: getLeadText(latest.temperament),
    motives: getLeadText(latest.motives),
    interests: getLeadText(latest.interests),
  };
}

export function renderCompare(state, uiState = {}) {
  const myName = uiState.compareName || "";
  const peerToken = uiState.compareToken || "";
  const mine = mySlice(state, myName || "Вы");
  const hasMine = Boolean(
    mine.holland || mine.belbin || mine.thomas || mine.biotime || mine.criticism || mine.interests,
  );
  const myToken = encodeCompareProfile(state, myName);
  const origin =
    typeof location !== "undefined" && /^https?:$/.test(location.protocol)
      ? location.origin
      : "https://ohayoni.github.io";
  const shareUrl = `${origin}/#/compare/${myToken}`;

  const peer = peerToken ? decodeCompareProfile(peerToken) : null;
  const diff = peer ? compareTwoProfiles(mine, peer) : null;

  const rows = [
    ["Профессиональный тип (Холланд)", mine.holland, peer?.holland],
    ["Командная роль (Белбин)", mine.belbin, peer?.belbin],
    ["Поведение в конфликте (Томас)", mine.thomas, peer?.thomas],
    ["Хронотип (Биовремя)", mine.biotime, peer?.biotime],
    ["Отношение к критике", mine.criticism, peer?.criticism],
    ["Темперамент", mine.temperament, peer?.temperament],
    ["Главный мотив", mine.motives, peer?.motives],
  ].filter(([, a, b]) => a || b);

  const comparisonHtml = peer
    ? `<section class="card fade" style="margin-top:16px">
        <div class="card-header">
          <div class="card-title">Карта рабочей совместимости: ${escapeHTML(mine.name)} × ${escapeHTML(peer.name)}</div>
          <div class="card-desc">Сравнение проходит локально в вашем браузере — данные никуда не отправляются.</div>
        </div>
        <div class="card-content">
          <div class="table-scroll">
            <table class="matrix-table compare-table">
              <thead><tr><th>Методика</th><th>${escapeHTML(mine.name)}</th><th>${escapeHTML(peer.name)}</th></tr></thead>
              <tbody>
                ${rows
                  .map(
                    ([label, a, b]) => `<tr>
                      <th scope="row">${escapeHTML(label)}</th>
                      <td>${escapeHTML(a || "не пройдено")}</td>
                      <td>${escapeHTML(b || "не пройдено")}</td>
                    </tr>`,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>

          <div class="synth-grid" style="margin-top:18px">
            <div class="synth-col">
              <div class="eyebrow">Где вы усиливаете друг друга</div>
              ${diff.synergy.length ? `<ul class="small" style="margin:8px 0 0;padding-left:18px">${diff.synergy.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}</ul>` : '<p class="small muted" style="margin-top:6px">Пройдите Белбина, Холланда и Биовремя для более точной карты.</p>'}
            </div>
            <div class="synth-col">
              <div class="eyebrow">Возможные точки трения</div>
              ${diff.friction.length ? `<ul class="small" style="margin:8px 0 0;padding-left:18px">${diff.friction.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}</ul>` : '<p class="small muted" style="margin-top:6px">Явных зон конфликта не обнаружено.</p>'}
            </div>
            <div class="synth-col">
              <div class="eyebrow">Советы для совместной работы</div>
              <ul class="small" style="margin:8px 0 0;padding-left:18px">${diff.tips.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}</ul>
            </div>
          </div>
        </div>
      </section>`
    : peerToken
      ? `<div class="card card-secondary" style="margin-top:16px"><div class="card-content small muted">Не удалось прочитать ссылку партнёра — проверьте, что она скопирована полностью.</div></div>`
      : "";

  return `<div class="back-row no-print"><button class="btn btn-ghost btn-sm" data-action="open-profile">${icon("arrow-left")} К сводному профилю</button></div>
    <h1 style="font-size:24px;margin-bottom:6px">Сравнение с другом или коллегой</h1>
    <p class="small muted" style="margin-bottom:18px">Компактный срез ваших результатов упаковывается прямо в ссылку (base64, без сервера). Обменяйтесь ссылками и посмотрите карту совместимости.</p>

    <div class="card fade">
      <div class="card-header">
        <div class="card-title">1. Поделитесь своей ссылкой</div>
        <div class="card-desc">В ссылку попадают только названия ведущих типов (Холланд, Белбин, Томас, Биовремя, Критика, Темперамент, Мотив).</div>
      </div>
      <div class="card-content stack">
        <label class="ws-field">
          <span>Ваше имя (по желанию)</span>
          <input class="ws-input" type="text" id="compare-name" value="${escapeHTML(myName)}" placeholder="Например, Анна" maxlength="40">
        </label>
        ${
          hasMine
            ? `<div class="row" style="gap:8px;flex-wrap:wrap">
                <input class="ws-input" type="text" id="compare-my-url" value="${escapeHTML(shareUrl)}" readonly style="flex:1;min-width:220px">
                <button class="btn btn-primary btn-sm" data-action="copy-compare-link">${icon("share")} Скопировать ссылку</button>
              </div>`
            : `<p class="small muted">Пройдите хотя бы один тест (например, Белбина, Томаса, Холланда или Биовремя), чтобы сформировать ссылку.</p>`
        }
      </div>
    </div>

    <div class="card card-secondary fade" style="margin-top:14px">
      <div class="card-header">
        <div class="card-title">2. Вставьте ссылку друга или коллеги</div>
      </div>
      <div class="card-content">
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <input class="ws-input" type="text" id="compare-peer-input" value="${escapeHTML(peerToken)}" placeholder="Вставьте ссылку вида https://…/#/compare/… или код" style="flex:1;min-width:220px">
          <button class="btn btn-primary btn-sm" data-action="apply-compare-peer">Сравнить</button>
        </div>
      </div>
    </div>

    ${comparisonHtml}`;
}
