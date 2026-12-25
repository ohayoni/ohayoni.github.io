import { registry } from "../data/registry.js";
import { icon, pluralMethods } from "../utils.js";

export function renderAbout() {
  return `<div class="back-row no-print"><button class="btn btn-ghost btn-sm" data-action="home">${icon("arrow-left")} На главную</button></div>
    <div class="page-head">
      <h1>О проекте и контакты</h1>
      <p class="small muted">${pluralMethods(registry.length)} и практик для выбора профессии и понимания своего стиля работы.</p>
    </div>

    <div class="bento fade">
      <div class="bento-tile bento-tile--muted bento-span-4">
        <div class="eyebrow">Бесплатно</div>
        <p class="small muted" style="margin:0">Все тесты, профиль и экспорт открыты сразу и без оплаты в конце.</p>
      </div>

      <div class="bento-tile bento-tile--muted bento-span-4">
        <div class="eyebrow">Локально</div>
        <p class="small muted" style="margin:0">Без регистрации и серверов. Данные хранятся только в вашем браузере.</p>
      </div>

      <div class="bento-tile bento-tile--muted bento-span-4">
        <div class="eyebrow">Ориентир</div>
        <p class="small muted" style="margin:0">Классические опросники (Йовайши, Холланд, Белбин, Леонгард, Томас) и практики.</p>
      </div>

      <div class="bento-tile bento-span-6">
        <div class="eyebrow">Про термины</div>
        <p class="small muted" style="margin:0">Слова вроде «шизоидный» или «истероидный» в тестах характера — это названия стиля мышления и реакции на нагрузку, а не диагноз.</p>
      </div>

      <div class="bento-tile bento-span-6" id="feedback">
        <div class="eyebrow">Контакты</div>
        <div>
          <div style="font-weight:600">Максим, разработчик</div>
          <p class="tiny muted" style="margin:2px 0 0">Ошибки, идеи и предложения — пишите в Telegram.</p>
        </div>
        <div class="row-between" style="flex-wrap:wrap;gap:8px">
          <a class="btn btn-primary btn-sm" href="https://t.me/M0HET4" target="_blank" rel="noopener noreferrer">${icon("message-circle")} @M0HET4</a>
          <span class="tiny muted"><a href="https://t.me/M0HET4" target="_blank" rel="noopener noreferrer">t.me/M0HET4</a></span>
        </div>
      </div>
    </div>`;
}
