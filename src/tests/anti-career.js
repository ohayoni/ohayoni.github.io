import { escapeHTML } from "../utils.js";

export const ANTI_CAREER_ITEMS = [
  { id: "cold-calls", label: "Холодные звонки и активные продажи незнакомцам", group: "Коммуникация" },
  { id: "open-space", label: "Шумный открытый опенспейс без возможности уединиться", group: "Среда" },
  { id: "vague-tz", label: "Размытое ТЗ без чётких критериев и дедлайнов", group: "Процессы" },
  { id: "strict-9-18", label: "Жёсткий график 9:00–18:00 с контролем минут в офисе", group: "График" },
  { id: "public-speaking", label: "Частые публичные выступления перед большой аудиторией", group: "Коммуникация" },
  { id: "monotonous-tables", label: "Монотонное заполнение таблиц и однотипных отчётов", group: "Задачи" },
  { id: "micromanagement", label: "Микроменеджмент и согласование каждого шага с руководителем", group: "Процессы" },
  { id: "constant-meetings", label: "Постоянные созвоны по 4–5 часов каждый день", group: "Коммуникация" },
  { id: "solo-work", label: "Полностью одиночная работа без команды и живого общения", group: "Среда" },
  { id: "bureaucracy", label: "Много бюрократии, регламентов и долгих согласований", group: "Процессы" },
  { id: "overtime", label: "Регулярные авралы, переработки и задачи «на вчера»", group: "График" },
  { id: "unstable-income", label: "Нестабильный доход, полностью зависящий от процента со сделок", group: "Условия" },
  { id: "business-trips", label: "Частые командировки и разъездной характер работы", group: "График" },
  { id: "no-feedback", label: "Работа «в стол» без понятной обратной связи и видимого эффекта", group: "Процессы" },
  { id: "people-management", label: "Управление другими людьми, найм, контроль и увольнения", group: "Задачи" },
  { id: "physical-labor", label: "Физический труд, работа на ногах или на производстве", group: "Среда" },
  { id: "high-liability", label: "Высокая юридическая или материальная ответственность за ошибки", group: "Условия" },
  { id: "night-shifts", label: "Ночные смены, дежурства или ненормированный плавающий график", group: "График" },
  { id: "sales-kpi", label: "Жёсткие ежедневные планы и KPI по звонкам или продажам", group: "Условия" },
  { id: "no-learning", label: "Отсутствие новых задач — делать одно и то же годами", group: "Задачи" },
];

export default {
  id: "anti-career",
  icon: "x",
  kind: "swipe",
  title: "Анти-профориентатор: «Точно НЕ моё»",
  meta: "20 условий работы · быстрый свайпер",
  brief: "Отсейте красные флаги и условия, которые гарантированно приведут к выгоранию.",
  items: ANTI_CAREER_ITEMS,
  compute(answers = {}) {
    const redFlags = [];
    const tolerate = [];
    const ok = [];
    const byGroup = {};

    ANTI_CAREER_ITEMS.forEach((item, idx) => {
      const val = answers[idx];
      if (val === "no") {
        redFlags.push(item);
        byGroup[item.group] = (byGroup[item.group] || 0) + 1;
      } else if (val === "maybe") {
        tolerate.push(item);
      } else if (val === "ok") {
        ok.push(item);
      }
    });

    const groups = ["Коммуникация", "Среда", "Процессы", "График", "Задачи", "Условия"];
    const colors = [
      "var(--chart-1)",
      "var(--chart-2)",
      "var(--chart-3)",
      "var(--chart-4)",
      "var(--chart-5)",
      "var(--chart-6)",
    ];
    const scales = groups
      .map((g, i) => {
        const max = ANTI_CAREER_ITEMS.filter((x) => x.group === g).length;
        const value = byGroup[g] || 0;
        return {
          key: g,
          name: `Чувствительность: ${g}`,
          value,
          max,
          color: colors[i % colors.length],
          level: value >= Math.ceil(max * 0.66) ? "критично" : value > 0 ? "важно" : "спокойно",
        };
      })
      .sort((a, b) => b.value - a.value);

    const topGroup = scales[0];
    const leadName = redFlags.length
      ? `${redFlags.length} красных флагов (главное: ${topGroup.key.toLowerCase()})`
      : "Гибкость к условиям работы";

    const redListHtml = redFlags.length
      ? `<ul>${redFlags.map((x) => `<li><b>${escapeHTML(x.group)}:</b> ${escapeHTML(x.label)}</li>`).join("")}</ul>`
      : "<p>Вы не отметили жёстких красных флагов — это говорит о высокой адаптивности, но всё равно полезно проверять условия на испытательном сроке.</p>";

    const summary = `<p>Вы отметили <b>${redFlags.length}</b> критичных стоп-факторов, <b>${tolerate.length}</b> компромиссных и <b>${ok.length}</b> комфортных условий.</p>
      <p><b>Ваши главные красные флаги (проверяйте в вакансиях и на собеседовании):</b></p>
      ${redListHtml}
      <p class="small muted">Знать, чего вы точно не хотите, часто полезнее абстрактного списка «идеальных профессий»: это экономит месяцы на неподходящих откликах.</p>`;

    return {
      lead: {
        name: leadName,
        value: redFlags.length,
        level: redFlags.length >= 10 ? "строгий фильтр" : redFlags.length >= 5 ? "чёткие границы" : "гибкие границы",
      },
      redFlags,
      tolerate,
      ok,
      scales,
      summary,
    };
  },
};
