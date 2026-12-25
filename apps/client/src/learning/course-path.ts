import { getLessonPodcast } from "./lesson-podcasts.ts";
import type { LessonPodcast } from "./lesson-podcasts.ts";
import { courseLevels } from "./course-levels.ts";
import type { CourseLevel } from "./course-levels.ts";
import { getCourseModules, lessonModules } from "./lessons.ts";
import type { CourseId, Lesson } from "./lessons.ts";

export type CourseNode =
  | { kind: "practice"; lesson: Lesson; glyph: string }
  | { kind: "audio"; podcast: LessonPodcast };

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
    const nodes: CourseNode[] = module.steps.map((lesson, index) => ({
      kind: "practice",
      lesson,
      glyph: glyphs[lesson.id] ?? String(index + 1),
    }));
    const podcast = getLessonPodcast(id);
    if (podcast) nodes.splice(1, 0, { kind: "audio", podcast });
    return { id, title: module.title, nodes };
  }),
}));

export type CourseSection = typeof courseSections[number];
export type CourseTopic = CourseSection["topics"][number];

export function getCourseSections(id: CourseId, level: CourseLevel = "beginner"): readonly CourseSection[] {
  if (id === "javascript" && level === "beginner") return courseSections;
  return getCourseModules(id, level).map(module => ({
    title: module.title,
    description: courseLevels[level],
    topics: [{
      id: module.id,
      title: module.title,
      nodes: module.steps.map((lesson, index) => ({ kind: "practice", lesson, glyph: String(index + 1) })),
    }],
  }));
}
