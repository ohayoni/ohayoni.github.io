export default {
  id: "calling",
  icon: "sparkles",
  kind: "reflection",
  title: "Призвание",
  meta: "упражнение на размышление",
  brief: "Спокойно подумайте, что вас по-настоящему зовёт.",
  compute(answers = {}) {
    return {
      lead: { name: "Рефлексивная заметка" },
      text: answers.text || "",
    };
  },
};
