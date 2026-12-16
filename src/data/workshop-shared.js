import { trimStr } from "../utils.js";

export const SKILLS = [
  "Дизайн",
  "Аналитика",
  "Исследования",
  "Программирование",
  "Письмо и сторителлинг",
  "Обучение",
  "Коммуникация",
  "Управление проектами",
  "Маркетинг",
  "Визуализация данных",
  "Психология и поведение",
  "Продакшн",
  "Работа руками",
  "Наука",
  "Музыка и звук",
  "Иллюстрация",
  "Разработка игр",
  "Предпринимательство",
  "Комьюнити",
  "Видео и motion",
  "Фасилитация",
  "Тестирование и QA",
  "Руководство",
  "Систематизация",
];

export const EXPERIMENT_CHECKS = [
  {
    key: "market",
    label: "Проверил спрос: изучил 10 вакансий, задач или предложений рынка",
  },
  {
    key: "interviews",
    label: "Поговорил минимум с 3 людьми из целевой аудитории или профессии",
  },
  {
    key: "prototype",
    label: "Сделал небольшой пример работы и получил обратную связь",
  },
];

// Совместимые псевдонимы
export const B = SKILLS;
export const ye = EXPERIMENT_CHECKS;

const WORKSHOP_STEPS = {
  hybrid: 5,
  "golden-zone": 3,
  "t-shaped": 4,
  pitch: 4,
  experiment: 4,
};

export function workshopTotalSteps(workshopType) {
  return WORKSHOP_STEPS[workshopType] || 1;
}

export function isWorkshopReady(workshopType, answers = {}) {
  const e = answers || {};
  switch (workshopType) {
    case "hybrid":
      return (
        Array.isArray(e.skills) &&
        e.skills.length >= 2 &&
        e.skills.includes(e.skillA) &&
        e.skills.includes(e.skillB) &&
        e.skillA !== e.skillB &&
        Boolean(trimStr(e.product)) &&
        Boolean(trimStr(e.audience)) &&
        Boolean(trimStr(e.outcome))
      );
    case "golden-zone":
      return ["likes", "paid", "strengths"].every(
        (key) => Array.isArray(e[key]) && e[key].length > 0,
      );
    case "t-shaped":
      return (
        Array.isArray(e.deepAreas) &&
        e.deepAreas.length >= 1 &&
        e.deepAreas.length <= 2 &&
        e.deepAreas.every((area) => {
          const rating = Number(e.depthRatings && e.depthRatings[area]);
          return Number.isInteger(rating) && rating >= 1 && rating <= 5;
        }) &&
        Array.isArray(e.breadth) &&
        e.breadth.length >= 2
      );
    case "pitch":
      return [
        "role",
        "skill1",
        "skill2",
        "audience",
        "outcome",
        "example",
        "metric",
      ].every((key) => Boolean(trimStr(e[key])));
    case "experiment":
      return ["hypothesis", "audience", "problem", "experiment", "metric"].every(
        (key) => Boolean(trimStr(e[key])),
      );
    default:
      return false;
  }
}

export function workshopAnsweredSteps(workshopType, answers = {}) {
  const e = answers || {};
  const total = workshopTotalSteps(workshopType);
  if (e.done && isWorkshopReady(workshopType, e)) return total;
  let steps = 0;
  switch (workshopType) {
    case "hybrid":
      steps += Array.isArray(e.skills) && e.skills.length ? 1 : 0;
      steps +=
        e.skillA &&
        e.skillB &&
        e.skillA !== e.skillB &&
        (e.skills || []).includes(e.skillA) &&
        (e.skills || []).includes(e.skillB)
          ? 1
          : 0;
      steps += trimStr(e.product) ? 1 : 0;
      steps += trimStr(e.audience) ? 1 : 0;
      steps += trimStr(e.outcome) ? 1 : 0;
      break;
    case "golden-zone":
      steps += ["likes", "paid", "strengths"].filter(
        (key) => Array.isArray(e[key]) && e[key].length,
      ).length;
      break;
    case "t-shaped":
      steps += Array.isArray(e.deepAreas) && e.deepAreas.length ? 1 : 0;
      steps +=
        Array.isArray(e.deepAreas) &&
        e.deepAreas.some((area) => Number(e.depthRatings && e.depthRatings[area]) >= 1)
          ? 1
          : 0;
      steps += Array.isArray(e.breadth) && e.breadth.length ? 1 : 0;
      steps += Array.isArray(e.breadth) && e.breadth.length >= 3 ? 1 : 0;
      break;
    case "pitch":
      steps += trimStr(e.role) ? 1 : 0;
      steps += trimStr(e.skill1) && trimStr(e.skill2) ? 1 : 0;
      steps += trimStr(e.audience) && trimStr(e.outcome) ? 1 : 0;
      steps += trimStr(e.example) && trimStr(e.metric) ? 1 : 0;
      break;
    case "experiment":
      steps += trimStr(e.hypothesis) ? 1 : 0;
      steps += trimStr(e.audience) && trimStr(e.problem) ? 1 : 0;
      steps += trimStr(e.experiment) ? 1 : 0;
      steps += trimStr(e.metric) ? 1 : 0;
      break;
  }
  return Math.min(Math.max(0, total - 1), steps);
}

export function sanitizeWorkshopAnswers(workshopType, raw) {
  const e = raw && typeof raw === "object" ? raw : {};
  const out = {};
  const stringFields = {
    hybrid: ["customDraft", "skillA", "skillB", "product", "audience", "outcome"],
    "golden-zone": [],
    "t-shaped": [],
    pitch: ["role", "skill1", "skill2", "audience", "outcome", "example", "metric"],
    experiment: ["hypothesis", "audience", "problem", "experiment", "metric"],
  };
  (stringFields[workshopType] || []).forEach((field) => {
    if (typeof e[field] === "string") out[field] = e[field].slice(0, 2000);
  });

  const cleanList = (list, allowCustom = false, max = 30) => {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const result = [];
    for (const item of list) {
      if (typeof item !== "string") continue;
      const trimmed = item.trim().slice(0, 60);
      if (!trimmed) continue;
      if (!allowCustom && !SKILLS.includes(trimmed)) continue;
      if (
        allowCustom &&
        !/^[\p{L}\p{N}][\p{L}\p{N}\s+&.,()/#-]{0,59}$/u.test(trimmed)
      ) {
        continue;
      }
      if (seen.has(trimmed)) continue;
      seen.add(trimmed);
      result.push(trimmed);
      if (result.length >= max) break;
    }
    return result;
  };

  if (workshopType === "hybrid") {
    out.skills = cleanList(e.skills, true, 30);
  }
  if (workshopType === "golden-zone") {
    ["likes", "paid", "strengths"].forEach((key) => {
      out[key] = cleanList(e[key]);
    });
  }
  if (workshopType === "t-shaped") {
    out.deepAreas = cleanList(e.deepAreas).slice(0, 2);
    out.breadth = cleanList(e.breadth).filter((x) => !out.deepAreas.includes(x));
    out.depthRatings = {};
    if (e.depthRatings && typeof e.depthRatings === "object") {
      Object.entries(e.depthRatings).forEach(([key, val]) => {
        const num = Number(val);
        if (
          out.deepAreas.includes(key) &&
          Number.isInteger(num) &&
          num >= 1 &&
          num <= 5
        ) {
          out.depthRatings[key] = num;
        }
      });
    }
  }
  if (workshopType === "experiment") {
    out.checks = Array.isArray(e.checks)
      ? [
          ...new Set(
            e.checks.filter((key) => EXPERIMENT_CHECKS.some((c) => c.key === key)),
          ),
        ].slice(0, 3)
      : [];
  }
  out.done = e.done === true && isWorkshopReady(workshopType, out);
  return out;
}
