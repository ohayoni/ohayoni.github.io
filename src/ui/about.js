import { registry } from "../data/registry.js";
import { icon, pluralMethods } from "../utils.js";

export function renderAbout() {
  return `<div class="back-row no-print"><button class="btn btn-ghost btn-sm" data-action="home">${icon("arrow-left")} На главную</button></div>
    <h1 style="font-size:24px;margin-bottom:8px">О проекте и обратная связь</h1>
    <p class="small muted" style="margin-bottom:20px">Открытый диагностический комплекс для осознанного выбора профессии, понимания своего стиля работы и проверки карьерных гипотез.</p>

    <div class="card fade">
      <div class="card-header">
        <div class="card-title">Принципы сервиса</div>
      </div>
      <div class="card-content stack small">
        <p><b>100% бесплатно и без пейволлов.</b> Все ${pluralMethods(registry.length)} и практик, сводный профиль, ИИ-промпт, сравнение с другом и кабинет команды открыты полностью — без скрытой оплаты за расшифровку в конце теста.</p>
        <p><b>Приватность по умолчанию.</b> У сайта нет бэкенда и базы пользователей: ваши ответы, заметки и результаты хранятся только в <code>localStorage</code> вашего браузера. Вы в любой момент можете выгрузить их в JSON или удалить.</p>
        <p><b>Ориентир, а не приговор.</b> В комплексе собраны как классические психометрические опросники (Л. Йовайши, Дж. Холланд, Г. Резапкина, К. Леонгард, Р. Белбин, К. Томас, Р. Лазарус, М. Бреус), так и современные практические упражнения. Любой тест отражает срез текущего этапа жизни и служит поводом для диалога с собой или карьерным консультантом.</p>
      </div>
    </div>

    <div class="card card-secondary fade" style="margin-top:16px">
      <div class="card-header">
        <div class="card-title">Термины без страха</div>
      </div>
      <div class="card-content small muted">
        <p>В опросниках характера (тест Леонгарда, «7 радикалов») встречаются слова вроде <i>«шизоидный»</i>, <i>«истероидный»</i>, <i>«эпилептоидный»</i> или <i>«дистимический»</i>. В психологии личности и характерологии это <b>не медицинские диагнозы</b>, а условные названия стилей мышления, реакции на нагрузку и способа взаимодействовать с миром.</p>
        <p style="margin-bottom:0">Высокий балл по шкале означает лишь, что эта черта у вас заметна и требует подходящих условий работы.</p>
      </div>
    </div>

    <div class="card fade" style="margin-top:16px" id="feedback">
      <div class="card-header">
        <div class="card-title">Автор и обратная связь</div>
        <div class="card-desc">Нашли ошибку, есть идея новой методики или предложение по улучшению? Напишите напрямую.</div>
      </div>
      <div class="card-content stack">
        <div class="author-card">
          <div class="author-avatar" aria-hidden="true">М</div>
          <div class="pr-main">
            <div style="font-weight:600">Максим, разработчик</div>
            <div class="small muted">Автор и разработчик проекта «Профориентация»</div>
          </div>
          <a class="btn btn-primary btn-sm" href="https://t.me/M0HET4" target="_blank" rel="noopener noreferrer">${icon("message-circle")} Telegram @M0HET4</a>
        </div>
        <p class="tiny muted" style="margin:0">Прямая ссылка: <a href="https://t.me/M0HET4" target="_blank" rel="noopener noreferrer">t.me/M0HET4</a></p>
      </div>
    </div>`;
}
