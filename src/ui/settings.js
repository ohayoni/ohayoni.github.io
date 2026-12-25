import { icon } from "../utils.js";

export function renderSettings(state) {
  const bytes = new Blob([JSON.stringify(state)]).size;
  const themeBtn = (value, label) =>
    `<button class="btn ${state.theme === value ? "btn-primary" : "btn-outline"}" data-action="set-theme" data-value="${value}" aria-pressed="${state.theme === value}">${label}</button>`;

  return `<h1 style="font-size:22px;margin-bottom:18px">Настройки</h1>

    <div class="card card-secondary">
      <div class="card-header">
        <div class="card-title">Тема</div>
        <div class="card-desc">Применяется сразу.</div>
      </div>
      <div class="card-content">
        <div class="wrap">
          ${themeBtn("system", icon("monitor") + " Как в системе")}
          ${themeBtn("light", icon("sun") + " Светлая")}
          ${themeBtn("dark", icon("moon") + " Тёмная")}
        </div>
      </div>
    </div>

    <div class="card card-secondary" style="margin-top:14px">
      <div class="card-header"><div class="card-title">Вопросы и подсказки</div></div>
      <div class="card-content">
        <label class="switch-row">
          <span>
            <span class="small" style="font-weight:500;display:block">Автопереход к следующему вопросу</span>
            <span class="tiny muted">После ответа сразу открывается следующий вопрос.</span>
          </span>
          <span class="switch"><input type="checkbox" data-setting="autoAdvance" ${state.autoAdvance ? "checked" : ""}><i></i></span>
        </label>
        <div class="separator"></div>
        <div class="row-between" style="flex-wrap:wrap;gap:10px">
          <div>
            <span class="small" style="font-weight:500;display:block">Подсказки по новым функциям</span>
            <span class="tiny muted">Показываются один раз, когда новинка впервые появляется на экране.</span>
          </div>
          <button class="btn btn-outline btn-sm" data-action="reset-onboarding">${icon("sparkles")} Показать подсказки снова</button>
        </div>
      </div>
    </div>

    <div class="card card-secondary" style="margin-top:14px">
      <div class="card-header">
        <div class="card-title">Данные</div>
      </div>
      <div class="card-content">
        <div class="stack small">
          <div class="row-between"><span class="muted">Сохранённых результатов</span><b>${state.results.length}</b></div>
          <div class="row-between"><span class="muted">Объём данных</span><b>${(bytes / 1024).toFixed(1)} КБ</b></div>
        </div>
        <div class="separator"></div>
        <div class="wrap">
          <button class="btn btn-outline" data-action="export">${icon("download")} Экспорт JSON</button>
          <button class="btn btn-outline" data-action="import">${icon("upload")} Импорт JSON</button>
          <button class="btn btn-outline" data-action="print-dossier">${icon("download")} PDF / Печать</button>
          <button class="btn btn-outline" data-action="open-team">${icon("users")} Кабинет команды</button>
          <input type="file" accept="application/json,.json" id="import-file" hidden>
          <button class="btn btn-ghost" data-action="clear-all" style="color:var(--destructive)">${icon("trash-2")} Удалить все данные</button>
        </div>
      </div>
    </div>

    <div class="card card-secondary" style="margin-top:14px">
      <div class="card-header"><div class="card-title">О методиках</div></div>
      <div class="card-content small muted">
        <p><b>Матрица профессий</b> — 8 объектов труда × 8 видов деятельности, около 200 профессий.</p>
        <p><b>Лучший мотив деятельности</b> — парный турнир из 16 мотивов: помогает определить, что для вас главное при выборе профессии.</p>
        <p><b>Призвание</b> — упражнение на размышление, чтобы спокойно сформулировать, что вас по-настоящему зовёт.</p>
        <p><b>Тип мышления</b> (Г. Резапкина) — пять шкал: от предметно-действенного мышления до креативности.</p>
        <p><b>Профессиональные склонности</b> (Л. Йовайши, Г. Резапкина) — шесть видов деятельности.</p>
        <p><b>Тест Леонгарда</b> — десять акцентуаций характера.</p>
        <p><b>7 радикалов — по методу В. В. Пономаренко</b> — семь черт характера: от демонстративности до эмпатии.</p>
        <p><b>Холланд и Климов</b> — шесть профессиональных типов.</p>
        <p><b>Командные роли</b> (Р. М. Белбин) — восемь командных ролей по 7 блокам распределения баллов.</p>
        <p><b>Эмоциональный интеллект</b> (опросник EQ Н. Холла) — самосознание, самоконтроль, самомотивация, эмпатия и навыки взаимодействия.</p>
        <p><b>Определение темперамента</b> (опросник Г. Айзенка в модификации Г. Резапкиной) — общительность, эмоциональные реакции и проверка достоверности ответов.</p>
        <p><b>Копинг-поведение в стрессовых ситуациях</b> (С. Норман, Д. Эндлер, Д. Джеймс, М. Паркер; адаптация Т.А. Крюковой) — пять стратегий совладания: проблемно-ориентированная, эмоционально-ориентированная, избегание, отвлечение, поиск социальной поддержки.</p>
        <p><b>Копинг-тест Лазаруса</b> (Р. Лазарус, С. Фолкман; адаптация Т.Л. Крюковой, Е.В. Куфтяк, М.С. Замышляевой) — восемь копинг-механизмов: конфронтация, дистанцирование, самоконтроль, поиск поддержки, принятие ответственности, бегство-избегание, планирование, положительная переоценка.</p>
        <p><b>Тест описания поведения Томаса</b> (К. Томас) — пять стратегий поведения в конфликте: соперничество, сотрудничество, компромисс, избегание, приспособление.</p>
        <p><b>Тест на биовремя (Bio-Time Quiz)</b> (М. Бреус, пер. Е. Петровой; текст сверен с <a href="https://psytests.org/quiz/biotime.html" target="_blank" rel="noopener noreferrer">psytests.org</a>) — четыре хронотипа (Дельфин, Лев, Медведь, Волк), пики энергии и рекомендации по режиму дня и работы.</p>
        <p><b>Как вы относитесь к критике?</b> — 16 вопросов о том, как вы даёте обратную связь и реагируете на замечания в свой адрес.</p>
        <p><b>Скрещиваем ежа и ужа</b> — упражнение из презентации: сочетание увлечений и навыков в гипотезу продукта.</p>
        <p><b>Золотая зона</b> — пересечение интересов, оплачиваемых задач и сильных сторон по модели трёх кругов.</p>
        <p><b>T-shaped</b> — самооценка одной-двух глубоких областей и набора смежных компетенций.</p>
        <p><b>Питч гибридного специалиста</b> — конструктор позиционирования через реальный результат и доказательства.</p>
        <p><b>Один день в профессии: мини-кейсы</b> — 7 рабочих дилемм для проверки естественного стиля действий на практике.</p>
        <p><b>Анти-профориентатор: «Точно НЕ моё»</b> — быстрый свайпер 20 условий работы для составления личного списка красных флагов.</p>
        <p><b>Карьерный эксперимент на 7 дней</b> — практический план проверки гипотезы через рынок, разговоры и мини-проект с экспортом в календарь (.ics).</p>
        <p style="margin-bottom:0">Практические упражнения — авторские инструменты, а не стандартизированные психометрические тесты. Все результаты служат ориентиром и не заменяют консультацию психолога или проверку рыночного спроса. Автор и разработчик: Максим (<a href="https://t.me/M0HET4" target="_blank" rel="noopener noreferrer">t.me/M0HET4</a>).</p>
      </div>
    </div>`;
}
