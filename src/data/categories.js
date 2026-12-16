export const categories = [
  { id: "interests", icon: "compass", color: "var(--chart-1)", title: "Интересы и выбор профессии", brief: "К чему тянет и какие профессии подходят.", tests: ["interests", "holland", "matrix", "motives", "calling"] },
  { id: "personality", icon: "brain", color: "var(--chart-2)", title: "Личность и мышление", brief: "Тип мышления, темперамент, характер, хронотип, эмоции, роль в команде и поведение в стрессе.", tests: ["thinking", "leonhard", "seven-radicals", "temperament", "emotional-intelligence", "belbin", "coping-norman", "coping-lazarus", "thomas", "biotime"] },
  { id: "practice", icon: "flask-conical", color: "var(--chart-4)", title: "Практики и эксперименты", brief: "Упражнения, которые превращают выводы в гипотезы и проверку.", tests: ["hybrid-lab", "golden-zone", "t-shaped", "hybrid-pitch", "career-sprint"] },
];
export const categoryOf = id => categories.find(c => c.tests.includes(id));
