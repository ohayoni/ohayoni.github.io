import { getTest, registry } from "../data/registry.js";
import { SKILLS } from "../data/workshop-shared.js";
import { ANTI_CAREER_ITEMS } from "../tests/anti-career.js";

// Извлекаем последние результаты по каждому testId
export function latestByTest(results = []) {
  const map = {};
  for (const r of results) {
    if (r && r.testId && !map[r.testId]) {
      map[r.testId] = r;
    }
  }
  return map;
}

export function getLeadText(record) {
  return (record && record.leadSummary && record.leadSummary.name) || "";
}

// Авто-подсказки навыков из пройденных тестов для практик (workshop-views)
export function suggestSkillsFromState(state) {
  const latest = latestByTest(state.results);
  const picked = new Set();
  const add = (...list) => {
    list.forEach((s) => {
      if (SKILLS.includes(s)) picked.add(s);
    });
  };

  const holland = getLeadText(latest.holland);
  if (/Интеллектуальн/i.test(holland)) add("Аналитика", "Исследования", "Наука", "Программирование");
  if (/Артистическ/i.test(holland)) add("Дизайн", "Иллюстрация", "Письмо и сторителлинг", "Видео и motion");
  if (/Социальн/i.test(holland)) add("Коммуникация", "Обучение", "Психология и поведение", "Фасилитация");
  if (/Предпринимательск/i.test(holland)) add("Предпринимательство", "Маркетинг", "Управление проектами", "Руководство");
  if (/Офисн/i.test(holland)) add("Систематизация", "Аналитика", "Тестирование и QA", "Управление проектами");
  if (/Реалистическ/i.test(holland)) add("Работа руками", "Программирование", "Продакшн");

  const interests = getLeadText(latest.interests);
  if (/людьми/i.test(interests)) add("Коммуникация", "Обучение", "Комьюнити");
  if (/исследоват/i.test(interests)) add("Исследования", "Аналитика", "Наука");
  if (/эстетич/i.test(interests)) add("Дизайн", "Иллюстрация", "Письмо и сторителлинг");
  if (/практическ/i.test(interests)) add("Работа руками", "Продакшн");
  if (/планово/i.test(interests)) add("Систематизация", "Аналитика", "Визуализация данных");

  const thinking = getLeadText(latest.thinking);
  if (/Креатив/i.test(thinking)) add("Дизайн", "Письмо и сторителлинг", "Разработка игр");
  if (/Абстрактно|Словесно/i.test(thinking)) add("Аналитика", "Программирование", "Систематизация");
  if (/Образн/i.test(thinking)) add("Дизайн", "Визуализация данных", "Видео и motion");

  const dayCases = getLeadText(latest["day-cases"]);
  if (/Аналитик/i.test(dayCases)) add("Аналитика", "Исследования", "Визуализация данных");
  if (/Стратег/i.test(dayCases)) add("Управление проектами", "Предпринимательство", "Маркетинг");
  if (/Коммуникатор/i.test(dayCases)) add("Коммуникация", "Фасилитация", "Комьюнити");
  if (/Создатель/i.test(dayCases)) add("Дизайн", "Продакшн", "Письмо и сторителлинг");
  if (/Архитектор/i.test(dayCases)) add("Систематизация", "Программирование", "Тестирование и QA");

  return [...picked].slice(0, 10);
}

// Предзаполнение слайдеров интерактивного навигатора профессий из пройденных тестов
export function inferNavigatorSliders(state) {
  const latest = latestByTest(state.results);
  let peopleSystems = 50;
  let creativeStruct = 50;
  let stabilityRisk = 50;
  let depthBreadth = 50;
  let signals = 0;

  const holland = getLeadText(latest.holland);
  if (holland) {
    signals++;
    if (/Социальн/i.test(holland)) { peopleSystems -= 28; depthBreadth += 10; }
    if (/Интеллектуальн/i.test(holland)) { peopleSystems += 25; depthBreadth -= 18; }
    if (/Реалистическ/i.test(holland)) { peopleSystems += 30; creativeStruct += 12; }
    if (/Артистическ/i.test(holland)) { creativeStruct -= 32; stabilityRisk += 8; }
    if (/Офисн/i.test(holland)) { creativeStruct += 32; stabilityRisk -= 22; }
    if (/Предпринимательск/i.test(holland)) { peopleSystems -= 15; stabilityRisk += 28; depthBreadth += 22; }
  }

  const interests = getLeadText(latest.interests);
  if (interests) {
    signals++;
    if (/людьми/i.test(interests)) peopleSystems -= 20;
    if (/исследоват/i.test(interests)) { peopleSystems += 18; depthBreadth -= 12; }
    if (/эстетич/i.test(interests)) creativeStruct -= 22;
    if (/планово/i.test(interests)) { creativeStruct += 24; stabilityRisk -= 16; }
    if (/экстремал/i.test(interests)) stabilityRisk += 26;
  }

  const thinking = getLeadText(latest.thinking);
  if (thinking) {
    signals++;
    if (/Креатив|Образн/i.test(thinking)) creativeStruct -= 16;
    if (/Абстрактно/i.test(thinking)) { peopleSystems += 12; creativeStruct += 10; }
  }

  const temperament = getLeadText(latest.temperament);
  if (temperament) {
    signals++;
    if (/Сангвиник|Холерик/i.test(temperament)) { peopleSystems -= 12; stabilityRisk += 12; }
    if (/Флегматик|Меланхолик/i.test(temperament)) { peopleSystems += 12; stabilityRisk -= 12; }
  }

  const motive = getLeadText(latest.motives);
  if (motive) {
    signals++;
    if (/стабильн|гарант|спокой/i.test(motive)) stabilityRisk -= 20;
    if (/творч|свобод|самореал/i.test(motive)) creativeStruct -= 15;
    if (/управл|власт|карьер|бизнес|заработ/i.test(motive)) { stabilityRisk += 15; depthBreadth += 15; }
    if (/помощ|люд/i.test(motive)) peopleSystems -= 15;
  }

  const clamp100 = (n) => Math.max(0, Math.min(100, Math.round(n)));
  return {
    signals,
    peopleSystems: clamp100(peopleSystems),
    creativeStruct: clamp100(creativeStruct),
    stabilityRisk: clamp100(stabilityRisk),
    depthBreadth: clamp100(depthBreadth),
  };
}

// Детектор внутренних противоречий (Idea #5)
export function detectContradictions(state) {
  const latest = latestByTest(state.results);
  const items = [];

  const holland = getLeadText(latest.holland);
  const interests = getLeadText(latest.interests);
  const leonhard = getLeadText(latest.leonhard);
  const radicals = getLeadText(latest["seven-radicals"]);
  const temp = getLeadText(latest.temperament);
  const thomas = getLeadText(latest.thomas);
  const biotime = getLeadText(latest.biotime);
  const crit = getLeadText(latest.criticism);
  const motives = getLeadText(latest.motives);
  const thinking = getLeadText(latest.thinking);

  if (/Артистическ/i.test(holland) && (/Педантич/i.test(leonhard) || /Эпилептоид/i.test(radicals) || /Офисн/i.test(holland))) {
    items.push({
      title: "Творческий импульс × тяга к порядку",
      tension: "С одной стороны хочется свободы и самовыражения (Артистический тип), с другой — важны структура, точность и предсказуемость.",
      superpower: "Редкое сочетание для системного дизайна, архитектуры интерфейсов, арт-дирекшна, продюсирования и геймдизайна.",
    });
  }

  if ((/Социальн/i.test(holland) || /людьми/i.test(interests)) && (/Флегматик|Меланхолик/i.test(temp) || /Шизоид/i.test(radicals))) {
    items.push({
      title: "Интерес к людям × быстрая усталость от шума",
      tension: "Вам важна польза для людей, но плотный поток поверхностного общения и опенспейс быстро разряжают батарейку.",
      superpower: "Отлично раскрывается в глубоких форматах 1-на-1: UX-исследования, психология, коучинг, методист курсов, B2B-аккаунтинг.",
    });
  }

  if (/Волк/i.test(biotime) && (/Офисн/i.test(holland) || /планово/i.test(interests))) {
    items.push({
      title: "Вечерний пик энергии × любовь к системным ролям",
      tension: "Классические «офисные» и финансовые роли часто требуют старта в 9:00, когда ваш мозг ещё разгоняется.",
      superpower: "Ищите асинхронную удалёнку или гибкий старт с 11:00 в аналитике, QA, разработке или международной команде с западным часовым поясом.",
    });
  }

  if (/Соперничество/i.test(thomas) && /Эмоциональное/i.test(crit)) {
    items.push({
      title: "Напор в споре × высокая чувствительность к критике",
      tension: "Вы готовы жёстко отстаивать позицию, но встречная критика может восприниматься лично и выбивать из колеи.",
      superpower: "Помогает правило «отделять идею от личности» и письменная аргументация: в переговорах и продуктовых спорах это превращается в твёрдость без эскалации.",
    });
  }

  if (/Избегание|Приспособление/i.test(thomas) && (/Предпринимательск/i.test(holland) || /управл|деньг|заработ|карьер/i.test(motives))) {
    items.push({
      title: "Амбициозные цели × нелюбовь к жёстким конфликтам",
      tension: "Хочется роста и влияния, но отстаивать границы, бюджет или зарплату в открытом споре дискомфортно.",
      superpower: "Используйте дипломатичное лидерство: партнёрство, фасилитация, развитие продуктов через данные и аргументы, а не давление.",
    });
  }

  if (/Креатив/i.test(thinking) && (/Тревожн|Дистимич/i.test(leonhard) || /Тревожн/i.test(radicals))) {
    items.push({
      title: "Нестандартное мышление × страх ошибки",
      tension: "Вы генерируете сильные идеи, но внутренний критик может тормозить их запуск из-за желания всё перепроверить.",
      superpower: "Превращается в высокое качество решений, если тестировать гипотезы малыми безопасными итерациями (как в «Карьерном эксперименте на 7 дней»).",
    });
  }

  if (/Лев/i.test(biotime) && /Артистическ/i.test(holland)) {
    items.push({
      title: "Утренний хронотип × творческая сфера",
      tension: "Креативные индустрии и агентства часто живут в вечернем ритме с поздними созвонами и дедлайнами.",
      superpower: "Бронируйте утренние 3 часа под глубокую творческую работу до начала общих встреч — вы будете успевать больше остальных без переработок.",
    });
  }

  return items;
}

// Извлечение красных флагов из anti-career
export function getRedFlags(state) {
  const latest = latestByTest(state.results);
  const rec = latest["anti-career"];
  if (!rec || !rec.answers) return [];
  return ANTI_CAREER_ITEMS.filter((_, idx) => rec.answers[idx] === "no").map((x) => x.label);
}

// Инструкция ко мне (Personal User Manual — Idea #2)
export function buildUserManual(state) {
  const latest = latestByTest(state.results);
  const sections = [];

  const biotime = getLeadText(latest.biotime);
  if (biotime) {
    const schedules = {
      "Дельфин": "Лучший фокус — с 10:00 до 12:00. Важно избегать перегруза перед сном и оставлять буфер на восстановление.",
      "Лев": "Пик продуктивности — раннее утро (7:00–12:00). Самые сложные задачи лучше ставить в первую половину дня, после 17:00 ресурс падает.",
      "Медведь": "Пик концентрации — с 10:00 до 14:00. После обеда хорошо идут созвоны и рутина; стабильный 8-часовой сон критичен.",
      "Волк": "Медленный старт утром, два сильных пика — 12:00–14:00 и после 17:00. Утренние летучки в 9:00 снижают эффективность.",
    };
    const key = Object.keys(schedules).find((k) => biotime.includes(k));
    sections.push({
      label: "Энергия и график (Биовремя)",
      value: biotime,
      detail: key ? schedules[key] : "Учитывайте свой естественный суточный ритм при планировании сложных задач.",
    });
  }

  const belbin = getLeadText(latest.belbin);
  if (belbin) {
    sections.push({
      label: "Комфортная роль в команде (Белбин)",
      value: belbin,
      detail: "В этой роли я даю команде максимум пользы. Остальные функции лучше закрывать в связке с партнёрами.",
    });
  }

  const crit = getLeadText(latest.criticism);
  if (crit) {
    const map = [
      [/Деловое/i, "Спокойно воспринимаю прямую, предметную обратную связь с фактами и примерами — можно говорить без долгих смягчений."],
      [/Терпимое/i, "Лучше всего заходит конструктивный фидбэк 1-на-1: сначала контекст и цель, затем конкретные точки роста без перехода на личности."],
      [/Эмоциональное/i, "Мне важно бережное обсуждение 1-на-1 с акцентом на совместное решение задачи; публичная резкая критика снижает продуктивность."],
    ];
    const hit = map.find(([re]) => re.test(crit));
    sections.push({
      label: "Как давать мне обратную связь",
      value: crit,
      detail: hit ? hit[1] : "Предпочитаю предметную и уважительную обратную связь.",
    });
  }

  const thomas = getLeadText(latest.thomas);
  if (thomas) {
    sections.push({
      label: "Поведение в конфликтах (Томас)",
      value: thomas,
      detail: "В спорных ситуациях я естественнее всего опираюсь на эту стратегию — полезно проговаривать правила принятия решений заранее.",
    });
  }

  const coping = getLeadText(latest["coping-norman"]) || getLeadText(latest["coping-lazarus"]);
  if (coping) {
    sections.push({
      label: "Что помогает мне в стрессе",
      value: coping,
      detail: "При высокой нагрузке мне помогает ясность приоритетов и возможность переключиться в свой базовый способ совладания.",
    });
  }

  const motive = getLeadText(latest.motives);
  if (motive) {
    sections.push({
      label: "Главный драйвер в работе",
      value: motive,
      detail: "Если эта потребность закрыта в проекте, моя вовлечённость и инициативность максимальны.",
    });
  }

  const redFlags = getRedFlags(state);
  if (redFlags.length) {
    sections.push({
      label: "Что меня быстро выматывает (красные флаги)",
      value: `${redFlags.length} стоп-факторов`,
      detail: redFlags.slice(0, 5).join("; ") + (redFlags.length > 5 ? " и др." : "."),
    });
  }

  return sections;
}

export function formatUserManualMarkdown(state) {
  const sections = buildUserManual(state);
  if (!sections.length) return "";
  const lines = [
    "# Инструкция ко мне (Personal User Manual)",
    "",
    "_Собрано по результатам моих тестов на сервисе «Профориентация»_",
    "",
  ];
  for (const s of sections) {
    lines.push(`## ${s.label}`);
    lines.push(`**Профиль:** ${s.value}`);
    lines.push(s.detail);
    lines.push("");
  }
  return lines.join("\n").trim();
}

// Персональный список вопросов для собеседования (Idea #6)
export function buildInterviewQuestions(state) {
  const latest = latestByTest(state.results);
  const questions = [];
  const add = (q, why) => questions.push({ q, why });

  const motive = getLeadText(latest.motives);
  if (motive) {
    add(
      `Как в этой роли измеряется успех и есть ли здесь пространство для «${motive.toLowerCase()}»?`,
      `На основе вашего главного мотива: ${motive}`,
    );
  }

  const biotime = getLeadText(latest.biotime);
  if (/Волк|Дельфин/i.test(biotime)) {
    add(
      "Насколько гибкое начало рабочего дня и сколько обязательных созвонов проходит до 11:00?",
      `Хронотип: ${biotime}`,
    );
  } else if (/Лев/i.test(biotime)) {
    add(
      "Бывают ли регулярные вечерние созвоны или релизы после 18:00?",
      `Хронотип: ${biotime}`,
    );
  }

  const crit = getLeadText(latest.criticism);
  if (crit) {
    add(
      "Как в команде принято давать обратную связь: есть ли регулярные 1-на-1 и как разбираются ошибки?",
      `Отношение к критике: ${crit}`,
    );
  }

  const thomas = getLeadText(latest.thomas);
  if (thomas) {
    add(
      "Вспомните последний рабочий спор в команде — как его решили и за кем осталось финальное слово?",
      `Стиль в конфликте: ${thomas}`,
    );
  }

  const belbin = getLeadText(latest.belbin);
  if (belbin) {
    add(
      "Какие роли уже закрыты в команде, а чего команде сейчас сильнее всего не хватает?",
      `Ваша роль по Белбину: ${belbin}`,
    );
  }

  const coping = getLeadText(latest["coping-norman"]) || getLeadText(latest["coping-lazarus"]);
  if (coping) {
    add(
      "Как часто в команде случаются авралы и что происходит, если объём задач превышает реальный ресурс?",
      `Копинг-профиль: ${coping}`,
    );
  }

  const redFlags = getRedFlags(state);
  if (redFlags.some((x) => /размытое ТЗ/i.test(x))) {
    add("Как ставятся задачи и кто отвечает за финальные критерии приёмки?", "Ваш красный флаг: размытое ТЗ");
  }
  if (redFlags.some((x) => /микроменеджмент/i.test(x))) {
    add("Какой уровень автономии у этой позиции: что можно решать самостоятельно без согласований?", "Ваш красный флаг: микроменеджмент");
  }
  if (redFlags.some((x) => /переработки|аврал/i.test(x))) {
    add("Как команда планирует спринты и как компенсируются срочные задачи вне графика?", "Ваш красный флаг: переработки");
  }
  if (redFlags.some((x) => /созвон/i.test(x))) {
    add("Какая доля недели уходит на встречи, а сколько остаётся на спокойную фокусную работу?", "Ваш красный флаг: постоянные созвоны");
  }

  // Базовые сильные вопросы, чтобы список всегда содержал 7–9 пунктов
  const defaults = [
    ["По каким признакам через 3 месяца вы поймёте, что я отлично справляюсь на испытательном сроке?", "Защита от скрытых ожиданий"],
    ["Почему открылась эта вакансия и почему ушёл предыдущий человек (если позиция не новая)?", "Диагностика атмосферы в команде"],
    ["Какая самая неприятная или рутинная часть работы на этой должности?", "Честная проверка повседневных задач"],
    ["Как устроен рост внутри компании — что нужно сделать, чтобы вырасти за год?", "Прозрачность перспектив"],
  ];
  for (const [q, why] of defaults) {
    if (questions.length >= 9) break;
    add(q, why);
  }
  return questions.slice(0, 10);
}

// Сводный синтез профиля (Critical #1)
export function buildProfileSynthesis(state) {
  const latest = latestByTest(state.results);
  const completedCount = Object.keys(latest).filter((id) => getTest(id)).length;

  const strengths = [];
  const environment = [];
  const drains = [];

  const holland = getLeadText(latest.holland);
  const interests = getLeadText(latest.interests);
  const thinking = getLeadText(latest.thinking);
  const belbin = getLeadText(latest.belbin);
  const biotime = getLeadText(latest.biotime);
  const motives = getLeadText(latest.motives);
  const temp = getLeadText(latest.temperament);
  const dayCases = getLeadText(latest["day-cases"]);

  if (holland) strengths.push(`Профтип: ${holland}`);
  if (interests) strengths.push(`Ведущая склонность: ${interests}`);
  if (thinking) strengths.push(`Стиль мышления: ${thinking}`);
  if (belbin) strengths.push(`Командная роль: ${belbin}`);
  if (dayCases) strengths.push(`Поведение в кейсах: ${dayCases}`);

  if (biotime) environment.push(`Ритм дня под хронотип «${biotime}»`);
  if (motives) environment.push(`Наличие главного мотива: «${motives}»`);
  if (/Артистическ/i.test(holland)) environment.push("Свобода в выборе способов решения, минимум жёстких шаблонов");
  if (/Офисн/i.test(holland)) environment.push("Прозрачные процессы, чёткие критерии качества и порядок");
  if (/Интеллектуальн/i.test(holland)) environment.push("Сложные аналитические задачи и время на глубокое погружение");
  if (/Социальн/i.test(holland)) environment.push("Живой контакт с людьми и видимая польза от работы");
  if (/Предпринимательск/i.test(holland)) environment.push("Автономия, влияние на решения и измеримый бизнес-результат");
  if (/Флегматик|Меланхолик/i.test(temp)) environment.push("Спокойный предсказуемый темп без постоянного шума");
  if (/Сангвиник|Холерик/i.test(temp)) environment.push("Динамика, разнообразие задач и активное взаимодействие");

  const redFlags = getRedFlags(state);
  if (redFlags.length) {
    drains.push(...redFlags.slice(0, 5));
  }
  const crit = getLeadText(latest.criticism);
  if (/Эмоциональное/i.test(crit)) drains.push("Резкая публичная критика без конструктивной опоры");
  const leonhard = getLeadText(latest.leonhard);
  if (leonhard) drains.push(`Перегрузка по ведущей акцентуации (${leonhard})`);

  return {
    completedCount,
    totalCount: registry.length,
    latest,
    strengths,
    environment: [...new Set(environment)],
    drains: [...new Set(drains)],
    contradictions: detectContradictions(state),
    userManual: buildUserManual(state),
    interviewQuestions: buildInterviewQuestions(state),
  };
}

// Промпт для ИИ-разбора (Idea #1)
export function buildAiPrompt(state) {
  const latest = latestByTest(state.results);
  const lines = [
    "Выступи в роли опытного карьерного консультанта и организационного психолога.",
    "Ниже мои результаты профориентационных и личностных методик. Проанализируй их комплексно: найди точки совпадения, скрытые противоречия, идеальные условия работы, 5–7 конкретных современных ролей (с объяснением почему) и план первых 3 шагов на месяц.",
    "",
    "=== МОИ РЕЗУЛЬТАТЫ ===",
  ];

  for (const meta of registry) {
    const rec = latest[meta.id];
    if (!rec) continue;
    if (meta.kind === "reflection") {
      const txt = (rec.answers && rec.answers.text) || (state.notes && state.notes[meta.id]) || "";
      if (txt.trim()) {
        lines.push(`• ${meta.title}: «${txt.trim()}»`);
      }
      continue;
    }
    const lead = rec.leadSummary && rec.leadSummary.name ? rec.leadSummary.name : "";
    const extra = rec.leadSummary && rec.leadSummary.level ? ` (${rec.leadSummary.level})` : "";
    if (lead) {
      lines.push(`• ${meta.title}: ${lead}${extra}`);
    }
  }

  const redFlags = getRedFlags(state);
  if (redFlags.length) {
    lines.push("", "=== МОИ КРАСНЫЕ ФЛАГИ (ТОЧНО НЕ МОЁ) ===");
    redFlags.forEach((f) => lines.push(`- ${f}`));
  }

  const contradictions = detectContradictions(state);
  if (contradictions.length) {
    lines.push("", "=== ЗАМЕЧЕННЫЕ НАТЯЖЕНИЯ ===");
    contradictions.forEach((c) => lines.push(`- ${c.title}: ${c.tension}`));
  }

  lines.push(
    "",
    "=== ЧТО Я ХОЧУ ПОЛУЧИТЬ В ОТВЕТЕ ===",
    "1. Короткий портрет моего рабочего стиля (сильные стороны + риски выгорания).",
    "2. 5–7 конкретных современных профессий / ролей на стыке моих качеств.",
    "3. Какие типы компаний и команд мне подойдут, а каких лучше избегать.",
    "4. 3 конкретных вопроса для самопроверки и план теста гипотез на ближайшие 2 недели.",
  );

  return lines.join("\n");
}

// Кодирование и декодирование компактного среза профиля для ссылки сравнения (Idea #3)
export function encodeCompareProfile(state, displayName = "") {
  const latest = latestByTest(state.results);
  const payload = {
    v: 1,
    n: String(displayName || "").trim().slice(0, 40),
    h: getLeadText(latest.holland),
    b: getLeadText(latest.belbin),
    t: getLeadText(latest.thomas),
    bio: getLeadText(latest.biotime),
    c: getLeadText(latest.criticism),
    tmp: getLeadText(latest.temperament),
    m: getLeadText(latest.motives),
    i: getLeadText(latest.interests),
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeCompareProfile(token) {
  if (!token || typeof token !== "string") return null;
  try {
    const clean = token.trim().replace(/^.*\/compare\//, "").replace(/^#?\/?compare\//, "").replace(/\/$/, "");
    const b64 = clean.replace(/-/g, "+").replace(/_/g, "/");
    const pad = b64.length % 4 ? "=".repeat(4 - (b64.length % 4)) : "";
    const bin = atob(b64 + pad);
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || typeof parsed !== "object") return null;
    return {
      name: String(parsed.n || "Коллега / друг").slice(0, 40),
      holland: String(parsed.h || ""),
      belbin: String(parsed.b || ""),
      thomas: String(parsed.t || ""),
      biotime: String(parsed.bio || ""),
      criticism: String(parsed.c || ""),
      temperament: String(parsed.tmp || ""),
      motives: String(parsed.m || ""),
      interests: String(parsed.i || ""),
    };
  } catch {
    return null;
  }
}

export function compareTwoProfiles(mine, peer) {
  const synergy = [];
  const friction = [];
  const tips = [];

  if (mine.belbin && peer.belbin) {
    if (mine.belbin !== peer.belbin) {
      synergy.push(`Разные командные роли по Белбину («${mine.belbin}» и «${peer.belbin}») — вы закрываете разные этапы проекта и дополняете друг друга.`);
    } else {
      friction.push(`Одинаковая ведущая роль по Белбину («${mine.belbin}») — возможна конкуренция за одну и ту же зону, важно явно разделить ответственность.`);
    }
  }

  if (mine.holland && peer.holland) {
    if (mine.holland === peer.holland) {
      synergy.push(`Общий профессиональный тип («${mine.holland}») — вы быстро понимаете ценности и язык друг друга.`);
    } else {
      synergy.push(`Разные профессиональные типы («${mine.holland}» и «${peer.holland}») — сильная пара для гибридных задач на стыке дисциплин.`);
    }
  }

  if (mine.thomas && peer.thomas) {
    if (/Соперничество/i.test(mine.thomas) && /Соперничество/i.test(peer.thomas)) {
      friction.push("У обоих выражено «Соперничество» по Томасу — споры могут быстро нагреваться. Полезно заранее фиксировать критерии решений.");
    } else if (/Избегание/i.test(mine.thomas) && /Избегание/i.test(peer.thomas)) {
      friction.push("Оба склонны к «Избеганию» в конфликтах — есть риск копить недосказанность. Введите короткие регулярные ретроспективы.");
    } else if (/Сотрудничество|Компромисс/i.test(mine.thomas) || /Сотрудничество|Компромисс/i.test(peer.thomas)) {
      synergy.push(`Хороший баланс в переговорах: «${mine.thomas}» + «${peer.thomas}» позволяют находить рабочие договорённости.`);
    }
  }

  if (mine.biotime && peer.biotime) {
    const lionWolf =
      (/Лев/i.test(mine.biotime) && /Волк/i.test(peer.biotime)) ||
      (/Волк/i.test(mine.biotime) && /Лев/i.test(peer.biotime));
    if (lionWolf) {
      friction.push("Противоположные хронотипы (Лев и Волк): разные пики энергии. Ставьте общие созвоны в окно 12:00–15:00.");
    } else {
      synergy.push(`Совместимые биоритмы («${mine.biotime}» и «${peer.biotime}») — легко синхронизировать общие рабочие слоты.`);
    }
  }

  if (mine.criticism && peer.criticism) {
    if (/Деловое/i.test(mine.criticism) && /Эмоциональное/i.test(peer.criticism)) {
      tips.push("Вы привыкли к прямой деловой критике, а партнёру важнее бережная подача — добавляйте контекст и поддержку перед замечаниями.");
    } else if (/Эмоциональное/i.test(mine.criticism) && /Деловое/i.test(peer.criticism)) {
      tips.push("Партнёр может формулировать замечания прямо и сухо — это деловой стиль, а не личная претензия.");
    }
  }

  if (!tips.length) {
    tips.push("Обсудите друг с другом: в какие часы вам удобнее созваниваться, как вы предпочитаете получать обратную связь и кто отвечает за финальный дедлайн.");
  }

  return { synergy, friction, tips };
}

// Анализ команды (Idea #7: Кабинет команды)
export const BELBIN_ROLES_LIST = [
  "Председатель",
  "Формирователь",
  "Творец",
  "Эксперт",
  "Исполнитель",
  "Душа команды",
  "Исследователь ресурсов",
  "Финишер",
];

export function analyzeTeam(members = []) {
  const roleCoverage = Object.fromEntries(BELBIN_ROLES_LIST.map((r) => [r, []]));
  const thomasCounts = {};
  const bioCounts = {};

  for (const m of members) {
    if (m.belbin) {
      for (const role of BELBIN_ROLES_LIST) {
        if (m.belbin.toLowerCase().includes(role.toLowerCase())) {
          roleCoverage[role].push(m.name);
        }
      }
    }
    if (m.thomas) {
      const primary = m.thomas.split("+")[0].trim();
      thomasCounts[primary] = (thomasCounts[primary] || 0) + 1;
    }
    if (m.biotime) {
      const bio = ["Дельфин", "Лев", "Медведь", "Волк"].find((b) => m.biotime.includes(b)) || m.biotime;
      bioCounts[bio] = (bioCounts[bio] || 0) + 1;
    }
  }

  const missingRoles = BELBIN_ROLES_LIST.filter((r) => roleCoverage[r].length === 0);
  const overloadedRoles = BELBIN_ROLES_LIST.filter((r) => roleCoverage[r].length >= 3);

  const insights = [];
  if (missingRoles.includes("Финишер")) {
    insights.push("В команде нет выраженного «Финишера» — задачи могут зависать на последних 10% перед релизом. Назначьте явные чек-листы приёмки.");
  }
  if (missingRoles.includes("Творец")) {
    insights.push("Не хватает «Творца» — команда может идти проверенными рельсами, но буксовать в нестандартных задачах.");
  }
  if (missingRoles.includes("Председатель")) {
    insights.push("Нет выраженного «Председателя» — стоит явно закреплять фасилитатора на ключевых встречах.");
  }
  if (overloadedRoles.length) {
    insights.push(`Переизбыток ролей: ${overloadedRoles.join(", ")} — чётко разведите зоны ответственности, чтобы не было дублирования.`);
  }
  if (bioCounts["Лев"] && bioCounts["Волк"]) {
    insights.push("В команде есть и ранние «Львы», и вечерние «Волки» — лучшее общее окно для синхронизаций: 12:00–15:00.");
  }
  if (!insights.length && members.length >= 2) {
    insights.push("Команда выглядит сбалансированной по основным ролям — продолжайте сверять ожидания на ретроспективах.");
  }

  return { roleCoverage, missingRoles, overloadedRoles, thomasCounts, bioCounts, insights };
}

// Генерация .ics файла для «Карьерного эксперимента на 7 дней» (Idea #10)
export function generateCareerSprintIcs(computed) {
  const steps = computed.steps || [];
  const esc = (s) =>
    String(s || "")
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");

  const fmtDate = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}${m}${day}`;
  };

  const start = new Date();
  start.setDate(start.getDate() + 1); // начинаем с завтрашнего дня
  const nowStamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");

  const dayOffsets = [0, 1, 3, 5, 6];
  const events = steps.map((step, i) => {
    const d1 = new Date(start);
    d1.setDate(start.getDate() + (dayOffsets[i] ?? i));
    const d2 = new Date(d1);
    d2.setDate(d1.getDate() + 1);
    const desc = `${step.body}\n\nГипотеза: ${computed.hypothesis || ""}\nКритерий успеха: ${computed.metric || ""}`;
    return [
      "BEGIN:VEVENT",
      `UID:proforient-sprint-${i + 1}-${nowStamp}@ohayoni.github.io`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${fmtDate(d1)}`,
      `DTEND;VALUE=DATE:${fmtDate(d2)}`,
      `SUMMARY:${esc(`Карьерный спринт (${step.day}): ${step.title}`)}`,
      `DESCRIPTION:${esc(desc)}`,
      "END:VEVENT",
    ].join("\r\n");
  });

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Proforient//Career Sprint//RU",
    "CALSCALE:GREGORIAN",
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
