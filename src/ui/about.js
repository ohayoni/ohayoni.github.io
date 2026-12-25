import { registry } from "../data/registry.js";
import { icon, pluralMethods } from "../utils.js";

export function renderAbout() {
  return `<div class="back-row no-print"><button class="btn btn-ghost btn-sm" data-action="home">${icon("arrow-left")} На главную</button></div>
    <div class="page-head">
      <h1>О проекте и контакты</h1>
      <p class="small muted">Понятный инструмент, чтобы разобраться в себе, выбрать профессию и проверить карьерные идеи.</p>
    </div>

    <div class="bento fade">
      <div class="bento-tile bento-tile--ok bento-span-4">
        <div class="eyebrow">Бесплатно</div>
        <h2 class="bento-h2">Без пейволлов</h2>
        <p class="small muted" style="margin:0">Все ${pluralMethods(registry.length)}, сводный профиль и ИИ-промпт открыты полностью — без скрытой оплаты в конце.</p>
      </div>

      <div class="bento-tile bento-tile--info bento-span-4">
        <div class="eyebrow">Приватно</div>
        <h2 class="bento-h2">Без регистрации</h2>
        <p class="small muted" style="margin:0">Ответы хранятся только в вашем браузере. В любой момент можно скачать JSON или всё удалить.</p>
      </div>

      <div class="bento-tile bento-span-4">
        <div class="eyebrow">Подход</div>
        <h2 class="bento-h2">Ориентир, не ярлык</h2>
        <p class="small muted" style="margin:0">Классические методики (Йовайши, Холланд, Белбин, Леонгард, Томас) + современные практики на 7 дней.</p>
      </div>

      <div class="bento-tile bento-tile--muted bento-span-6">
        <div class="eyebrow">Термины без страха</div>
        <h2 class="bento-h2">Радикал ≠ диагноз</h2>
        <p class="small muted" style="margin:0">Слова вроде <i>«шизоидный»</i> или <i>«истероидный»</i> в тестах характера — это просто названия привычного стиля мышления и реакции на нагрузку, а не медицинский диагноз.</p>
      </div>

      <div class="bento-tile bento-tile--accent bento-span-6" id="feedback">
        <div class="eyebrow">Автор и обратная связь</div>
        <div class="author-card" style="padding:0;border:0;background:none">
          <div class="author-avatar" aria-hidden="true">М</div>
          <div class="pr-main">
            <div style="font-weight:600">Максим, разработчик</div>
            <div class="tiny muted">Идеи, баги и предложения — пишите напрямую</div>
          </div>
        </div>
        <div class="row-between" style="flex-wrap:wrap;gap:8px;margin-top:4px">
          <a class="btn btn-primary btn-sm" href="https://t.me/M0HET4" target="_blank" rel="noopener noreferrer">${icon("message-circle")} Telegram @M0HET4</a>
          <span class="tiny muted"><a href="https://t.me/M0HET4" target="_blank" rel="noopener noreferrer">t.me/M0HET4</a></span>
        </div>
      </div>
    </div>`;
}
