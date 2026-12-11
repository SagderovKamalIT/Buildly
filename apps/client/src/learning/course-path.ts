import { lessonModules } from "./lessons.ts";

const sectionMetadata = [
  { title: "Переменные", description: "Объявляй и обновляй значения", ids: ["variables"] },
  { title: "Данные и операции", description: "Работай с числами и строками", ids: ["types", "operators", "strings"] },
  { title: "Логика и условия", description: "Управляй тем, что делает программа", ids: ["logical-operators", "conditions", "ternary-operator"] },
  { title: "Массивы и функции", description: "Храни данные и переиспользуй код", ids: ["arrays", "functions"] },
];

const glyphs: Readonly<Record<string, string>> = {
  variables: "let",
  "variables-assignment": "=",
  "variables-const": "const",
  "variables-names": "Aa",
  "variables-review": "JS",
  types: "42",
  operators: "+",
  strings: "«»",
  "logical-operators": "&&",
  conditions: "if",
  "ternary-operator": "?:",
  arrays: "[ ]",
  functions: "ƒ",
};

export const courseSections = sectionMetadata.map(({ title, description, ids }) => ({
  title, description,
  topics: ids.map(id => {
    const module = lessonModules.find(item => item.id === id);
    if (!module) throw new Error("Course path contains an unknown topic: " + id);
    return {
      id, title: module.title,
      nodes: module.steps.map((lesson, index) => ({ lesson, glyph: glyphs[lesson.id] ?? String(index + 1) })),
    };
  }),
}));

export type CourseSection = typeof courseSections[number];
export type CourseTopic = CourseSection["topics"][number];
