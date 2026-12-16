import { tournamentProgress } from "../state.js";

const motives = [
  "Возможность получить известность, прославиться",
  "Возможность продолжать семейные традиции",
  "Возможность продолжать учёбу со своими товарищами",
  "Возможность служить людям",
  "Заработок",
  "Значение для экономики страны, общественное и государственное значение профессии",
  "Лёгкость поступления на работу",
  "Перспективность работы",
  "Позволяет проявить свои способности",
  "Позволяет общаться с людьми",
  "Обогащает знаниями",
  "Разнообразная по содержанию работа",
  "Романтичность, благородство профессии",
  "Творческий характер труда, возможность делать открытия",
  "Трудная, сложная профессия",
  "Чистая, лёгкая, спокойная работа"
];

export default {
  id: "motives",
  icon: "trophy",
  kind: "tournament",
  title: "Лучший мотив деятельности",
  meta: "16 мотивов · выбор из пар",
  brief: "Что для вас главное при выборе профессии.",
  motives,
  compute(answers = {}) {
    const picks = Array.isArray(answers.picks) ? answers.picks : [];
    const progress = tournamentProgress(picks, motives.length);
    const winner = progress.done ? motives[progress.winner] : "";
    return {
      lead: { name: winner },
      winner,
      picks: picks.map((idx) => motives[idx]),
    };
  },
};
