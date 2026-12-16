import { icon } from "../utils.js";

export function renderSettings(state) {
  const bytes = new Blob([JSON.stringify(state)]).size;
  const themeBtn = (value, label) =>
    `<button class="btn ${state.theme === value ? "btn-primary" : "btn-outline"}" data-action="set-theme" data-value="${value}" aria-pressed="${state.theme === value}">${label}</button>`;

  return `<h1 style="font-size:22px;margin-bottom:18px">Настройки</h1>

    <div class="card">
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

    <div class="card" style="margin-top:14px">
      <div class="card-header"><div class="card-title">Вопросы</div></div>
      <div class="card-content">
        <label class="switch-row">
          <span>
            <span class="small" style="font-weight:500;display:block">Автопереход к следующему вопросу</span>
            <span class="tiny muted">После ответа сразу открывается следующий вопрос.</span>
          </span>
          <span class="switch"><input type="checkbox" data-setting="autoAdvance" ${state.autoAdvance ? "checked" : ""}><i></i></span>
        </label>
      </div>
    </div>

    <div class="card" style="margin-top:14px">
      <div class="card-header">
        <div class="card-title">Данные</div>
        <div class="card-desc">Ответы и результаты хранятся локально в браузере. Обезличенная статистика посещений собирается аналитикой, если она подключена.</div>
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
          <input type="file" accept="application/json,.json" id="import-file" hidden>
          <button class="btn btn-ghost" data-action="clear-all" style="color:var(--destructive)">${icon("trash-2")} Удалить все данные</button>
        </div>
      </div>
    </div>

    <div class="card" style="margin-top:14px">
      <div class="card-header"><div class="card-title">О методиках</div></div>
      <div class="card-content small muted">
        <p><b>Матрица профессий</b> — 8 объектов труда × 8 видов деятельности, около 200 профессий.</p>
        <p><b>Лучший мотив деятельности</b> — парный турнир из 16 мотивов: помогает определить, что для вас главное при выборе профессии.</p>
        <p><b>Призвание</b> — упражнение на размышление, чтобы спокойно сформулировать, что вас по-настоящему зовёт.</p>
        <p><b>Тип мышления</b> (Г. Резапкина) — пять шкал: от предметно-действенного мышления до креативности.</p>
        <p><b>Профессиональные склонности</b> (Л. Йовайши, Г. Резапкина) — шесть видов деятельности.</p>
        <p><b>Тест Леонгарда</b> — десять акцентуаций характера.</p>
        <p><b>7 радикалов — по методу В. В. Пономаренко.</b> 42 вопроса: <a href="https://testometrika.com/personality/personality-radicals-method/" target="_blank" rel="noopener noreferrer">Testometrika</a>. Расчёт и пояснения — локальная интерпретация, не опубликованный ключ источника. Не оригинальный тест Пономаренко; только для самонаблюдения.</p>
        <p><b>Холланд и Климов</b> — шесть профессиональных типов.</p>
        <p><b>Командные роли</b> (Р. М. Белбин) — восемь командных ролей по 7 блокам распределения баллов.</p>
        <p><b>Эмоциональный интеллект</b> (опросник EQ Н. Холла) — самосознание, самоконтроль, самомотивация, эмпатия и навыки взаимодействия.</p>
        <p><b>Определение темперамента</b> (опросник Г. Айзенка в модификации Г. Резапкиной) — общительность, эмоциональные реакции и проверка достоверности ответов.</p>
        <p><b>Копинг-поведение в стрессовых ситуациях</b> (С. Норман, Д. Эндлер, Д. Джеймс, М. Паркер; адаптация Т.А. Крюковой) — пять стратегий совладания: проблемно-ориентированная, эмоционально-ориентированная, избегание, отвлечение, поиск социальной поддержки.</p>
        <p><b>Копинг-тест Лазаруса</b> (Р. Лазарус, С. Фолкман; адаптация Т.Л. Крюковой, Е.В. Куфтяк, М.С. Замышляевой) — восемь копинг-механизмов: конфронтация, дистанцирование, самоконтроль, поиск поддержки, принятие ответственности, бегство-избегание, планирование, положительная переоценка.</p>
        <p><b>Тест описания поведения Томаса</b> (К. Томас) — пять стратегий поведения в конфликте: соперничество, сотрудничество, компромисс, избегание, приспособление.</p>
        <p><b>Тест на биовремя (Bio-Time Quiz)</b> (М. Бреус, пер. Е. Петровой; текст сверен с <a href="https://psytests.org/quiz/biotime.html" target="_blank" rel="noopener noreferrer">psytests.org</a>) — четыре хронотипа (Дельфин, Лев, Медведь, Волк), пики энергии и рекомендации по режиму дня и работы.</p>
        <p><b>Скрещиваем ежа и ужа</b> — упражнение из презентации: сочетание увлечений и навыков в гипотезу продукта.</p>
        <p><b>Золотая зона</b> — пересечение интересов, оплачиваемых задач и сильных сторон по модели трёх кругов.</p>
        <p><b>T-shaped</b> — самооценка одной-двух глубоких областей и набора смежных компетенций.</p>
        <p><b>Питч гибридного специалиста</b> — конструктор позиционирования через реальный результат и доказательства.</p>
        <p><b>Карьерный эксперимент на 7 дней</b> — практический план проверки гипотезы через рынок, разговоры и мини-проект.</p>
        <p style="margin-bottom:0">Пять практических упражнений — авторские инструменты по мотивам презентации, а не стандартизированные психометрические тесты. Все результаты служат ориентиром и не заменяют консультацию психолога или проверку рыночного спроса.</p>
      </div>
    </div>`;
}
