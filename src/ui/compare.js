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
    ["Профтип (Холланд)", mine.holland, peer?.holland],
    ["Роль в команде (Белбин)", mine.belbin, peer?.belbin],
    ["Конфликты (Томас)", mine.thomas, peer?.thomas],
    ["Ритм дня (Биовремя)", mine.biotime, peer?.biotime],
    ["Критика", mine.criticism, peer?.criticism],
    ["Темперамент", mine.temperament, peer?.temperament],
    ["Главный мотив", mine.motives, peer?.motives],
  ].filter(([, a, b]) => a || b);

  const comparisonHtml = peer
    ? `<div class="bento fade" style="margin-top:16px">
        <div class="bento-tile bento-tile--accent bento-span-12">
          <div class="eyebrow">Карта совместимости</div>
          <h2 class="bento-h2" style="margin-top:2px">${escapeHTML(mine.name)} × ${escapeHTML(peer.name)}</h2>
        </div>

        <div class="bento-tile bento-tile--ok bento-span-4">
          <div class="eyebrow">Где усиливаете друг друга</div>
          ${
            diff.synergy.length
              ? `<ul class="bento-list">${diff.synergy.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}</ul>`
              : '<p class="small muted" style="margin:0">Пройдите Белбина, Холланда и Биовремя — появятся точные совпадения.</p>'
          }
        </div>

        <div class="bento-tile bento-tile--warn bento-span-4">
          <div class="eyebrow">Где могут быть трения</div>
          ${
            diff.friction.length
              ? `<ul class="bento-list">${diff.friction.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}</ul>`
              : '<p class="small muted" style="margin:0">Явных зон конфликта не видно.</p>'
          }
        </div>

        <div class="bento-tile bento-tile--info bento-span-4">
          <div class="eyebrow">Как лучше работать вместе</div>
          <ul class="bento-list">${diff.tips.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}</ul>
        </div>

        <div class="bento-tile bento-span-12">
          <h3 class="bento-h2">Сравнение по тестам</h3>
          <div class="table-scroll">
            <table class="matrix-table compare-table">
              <thead><tr><th>Тест</th><th>${escapeHTML(mine.name)}</th><th>${escapeHTML(peer.name)}</th></tr></thead>
              <tbody>
                ${rows
                  .map(
                    ([label, a, b]) => `<tr>
                      <th scope="row">${escapeHTML(label)}</th>
                      <td>${escapeHTML(a || "—")}</td>
                      <td>${escapeHTML(b || "—")}</td>
                    </tr>`,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>`
    : peerToken
      ? `<div class="bento-tile bento-tile--warn fade" style="margin-top:14px">
          <p class="small" style="margin:0">Ссылка не распозналась — проверьте, что скопировали её целиком.</p>
        </div>`
      : "";

  return `<div class="back-row no-print"><button class="btn btn-ghost btn-sm" data-action="open-profile">${icon("arrow-left")} К профилю</button></div>
    <div class="page-head">
      <h1>Сравнение с другом или коллегой</h1>
      <p class="small muted">Обменяйтесь ссылками, чтобы увидеть синергию и точки трения. Без регистрации и серверов.</p>
    </div>

    <div class="bento fade">
      <div class="bento-tile bento-span-6">
        <div>
          <div class="bento-step-head">
            <span class="bento-step-num">1</span>
            <h2 class="bento-h2">Ваша ссылка</h2>
          </div>
          <p class="tiny muted" style="margin:6px 0 0">Внутрь попадают только названия ваших ведущих типов.</p>
        </div>
        <div class="stack" style="gap:10px">
          <input class="ws-input" type="text" id="compare-name" value="${escapeHTML(myName)}" placeholder="Ваше имя (необязательно)" aria-label="Ваше имя" maxlength="40">
          ${
            hasMine
              ? `<div class="row" style="gap:8px;flex-wrap:wrap">
                  <input class="ws-input" type="text" id="compare-my-url" value="${escapeHTML(shareUrl)}" readonly aria-label="Ваша ссылка для сравнения" style="flex:1;min-width:160px">
                  <button class="btn btn-primary btn-sm" data-action="copy-compare-link">${icon("share")} Скопировать</button>
                </div>`
              : `<div class="stack" style="gap:8px">
                  <p class="small muted" style="margin:0">Пройдите хотя бы один тест — например, роли Белбина или Холланда.</p>
                  <button class="btn btn-primary btn-sm" data-action="open-test" data-id="belbin" style="align-self:flex-start">${icon("play")} Пройти Белбина</button>
                </div>`
          }
        </div>
      </div>

      <div class="bento-tile bento-tile--muted bento-span-6">
        <div>
          <div class="bento-step-head">
            <span class="bento-step-num">2</span>
            <h2 class="bento-h2">Ссылка друга</h2>
          </div>
          <p class="tiny muted" style="margin:6px 0 0">Вставьте ссылку, которую вам прислал друг или коллега.</p>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <input class="ws-input" type="text" id="compare-peer-input" value="${escapeHTML(peerToken)}" placeholder="Вставьте ссылку сюда…" aria-label="Ссылка друга" style="flex:1;min-width:160px">
          <button class="btn btn-primary btn-sm" data-action="apply-compare-peer">Сравнить</button>
        </div>
      </div>
    </div>

    ${comparisonHtml}`;
}
