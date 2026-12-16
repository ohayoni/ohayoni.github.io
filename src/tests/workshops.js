import { trimStr } from "../utils.js";

export function computeWorkshop(workshop, answers = {}) {
  const e = answers || {};
  if (workshop === "hybrid") {
    const skills = e.skills || [];
    const combos = [];
    for (let i = 0; i < skills.length; i++) {
      for (let j = i + 1; j < skills.length; j++) {
        combos.push([skills[i], skills[j]]);
      }
    }
    const pitch = `Я делаю ${trimStr(e.product)} с помощью ${e.skillA} + ${e.skillB} для ${trimStr(e.audience)}, чтобы ${trimStr(e.outcome)}.`;
    return {
      lead: {
        name: `${e.skillA} + ${e.skillB}`,
        value: skills.length,
        level: "гибридная гипотеза",
      },
      skills,
      pairCount: combos.length,
      combos,
      pitch,
      product: trimStr(e.product),
      audience: trimStr(e.audience),
      outcome: trimStr(e.outcome),
    };
  }

  if (workshop === "golden-zone") {
    const likes = e.likes || [];
    const paid = e.paid || [];
    const strengths = e.strengths || [];
    const all = likes.filter((x) => paid.includes(x) && strengths.includes(x));
    const pairLP = likes.filter((x) => paid.includes(x));
    const pairLS = likes.filter((x) => strengths.includes(x));
    const pairPS = paid.filter((x) => strengths.includes(x));
    const count = all.length;
    return {
      lead: {
        name: count ? all.slice(0, 3).join(" · ") : "Золотая зона пока не найдена",
        value: count,
        level: count ? "совпадение трёх кругов" : "нужна проверка гипотезы",
      },
      likes,
      paid,
      strengths,
      all,
      pairLP,
      pairLS,
      pairPS,
    };
  }

  if (workshop === "t-shaped") {
    const areas = (e.deepAreas || []).map((name) => ({
      name,
      value: Number(e.depthRatings && e.depthRatings[name]) || 0,
    }));
    const breadth = e.breadth || [];
    const avg = areas.length
      ? areas.reduce((sum, item) => sum + item.value, 0) / areas.length
      : 0;
    let leadName;
    let advice;
    if (avg >= 4 && breadth.length >= 4) {
      leadName = "Выраженный T-shaped профиль по самооценке";
      advice =
        "Подкрепите глубину кейсом с измеримым результатом и покажите, как смежные навыки помогли решить задачу целиком.";
    } else if (avg >= 3 && breadth.length >= 2) {
      leadName = "T-shaped профиль формируется";
      advice =
        "Сохраните выбранную вертикаль, а ширину развивайте через один реальный проект на стыке навыков.";
    } else {
      leadName = "Профиль пока в поиске формы";
      advice =
        "Выберите одну главную область для системной практики и добавляйте смежные навыки через конкретные проекты, а не отдельные поверхностные курсы.";
    }
    return {
      lead: {
        name: leadName,
        value: Math.round(avg * 10) / 10,
        level: `глубина ${avg.toFixed(1)}/5`,
      },
      areas,
      breadth,
      avg,
      advice,
    };
  }

  if (workshop === "pitch") {
    const text = `Я не просто ${trimStr(e.role)}. Я использую ${trimStr(e.skill1)} и ${trimStr(e.skill2)}, чтобы ${trimStr(e.outcome)} для ${trimStr(e.audience)}. Например, ${trimStr(e.example)}. Результат: ${trimStr(e.metric)}.`;
    return {
      lead: {
        name: `${trimStr(e.role)} + ${trimStr(e.skill1)} + ${trimStr(e.skill2)}`,
        value: 1,
        level: "питч готов",
      },
      text,
      role: trimStr(e.role),
      skill1: trimStr(e.skill1),
      skill2: trimStr(e.skill2),
      audience: trimStr(e.audience),
      outcome: trimStr(e.outcome),
      example: trimStr(e.example),
      metric: trimStr(e.metric),
    };
  }

  if (workshop === "experiment") {
    const checks = e.checks || [];
    return {
      lead: {
        name: trimStr(e.hypothesis),
        value: checks.length,
        level: `проверки ${checks.length}/3`,
      },
      hypothesis: trimStr(e.hypothesis),
      audience: trimStr(e.audience),
      problem: trimStr(e.problem),
      experiment: trimStr(e.experiment),
      metric: trimStr(e.metric),
      checks,
      steps: [
        {
          day: "День 1",
          title: "Уточнить гипотезу",
          body: `Для кого: ${trimStr(e.audience)}. Какую задачу решаем: ${trimStr(e.problem)}.`,
        },
        {
          day: "Дни 2–3",
          title: "Проверить реальность проблемы",
          body: "Посмотреть вакансии и существующие решения; поговорить с потенциальными пользователями или практиками.",
        },
        {
          day: "Дни 4–5",
          title: "Сделать минимальный тест",
          body: trimStr(e.experiment),
        },
        {
          day: "День 6",
          title: "Собрать обратную связь",
          body: "Попросить несколько представителей аудитории оценить результат по одному и тому же критерию.",
        },
        {
          day: "День 7",
          title: "Принять решение",
          body: `Критерий успеха: ${trimStr(e.metric)}. Решение — продолжать, изменить гипотезу или остановить эксперимент.`,
        },
      ],
    };
  }

  return { lead: { name: "Практика", value: 0, level: "нет данных" } };
}

export const workshops = [
  {
    id: "hybrid-lab",
    icon: "git-merge",
    kind: "workshop",
    workshop: "hybrid",
    badge: "Практика",
    title: "Скрещиваем ежа и ужа",
    meta: "Гибридная профессия из навыков",
    brief:
      "Соедините разные интересы, придумайте продукт и сформулируйте ценность сочетания.",
    compute(answers) {
      return computeWorkshop("hybrid", answers);
    },
  },
  {
    id: "golden-zone",
    icon: "venn",
    kind: "workshop",
    workshop: "golden-zone",
    badge: "Практика",
    title: "Золотая зона: диаграмма Венна",
    meta: "Интересы × рынок × сильные стороны",
    brief:
      "Найдите пересечение того, что нравится, за что платят и что у вас получается.",
    compute(answers) {
      return computeWorkshop("golden-zone", answers);
    },
  },
  {
    id: "t-shaped",
    icon: "t-shape",
    kind: "workshop",
    workshop: "t-shaped",
    badge: "Практика",
    title: "Профиль T-shaped",
    meta: "Глубина экспертизы и ширина навыков",
    brief:
      "Выберите 1–2 глубокие области и набор смежных навыков, которые усиливают друг друга.",
    compute(answers) {
      return computeWorkshop("t-shaped", answers);
    },
  },
  {
    id: "hybrid-pitch",
    icon: "message-square-text",
    kind: "workshop",
    workshop: "pitch",
    badge: "Практика",
    title: "Питч гибридного специалиста",
    meta: "Представьте сочетание через результат",
    brief:
      "Соберите короткое объяснение своей ценности для работодателя на основе проекта и доказательств.",
    compute(answers) {
      return computeWorkshop("pitch", answers);
    },
  },
  {
    id: "career-sprint",
    icon: "flask-conical",
    kind: "workshop",
    workshop: "experiment",
    badge: "Проверка гипотезы",
    title: "Карьерный эксперимент на 7 дней",
    meta: "Проверка идеи небольшими тестами",
    brief:
      "Составьте план проверки направления: спрос, разговоры с людьми, прототип и критерий успеха.",
    compute(answers) {
      return computeWorkshop("experiment", answers);
    },
  },
];

export const getWorkshop = (id) => workshops.find((item) => item.id === id);
