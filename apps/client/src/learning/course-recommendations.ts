import type { CourseLevel } from "./course-levels.ts";
import { courseCatalog, getCourseLessonCount } from "./lessons.ts";
import type { CourseId } from "./lessons.ts";

type Recommendation = { courseId: CourseId; reason: string };
type Goal = { title: string; detail: string; courses: readonly Recommendation[]; experiencedFirst?: CourseId };

export const learningGoals = {
  foundations: {
    title: "Сделать первые шаги в коде",
    detail: "Разобраться с переменными, условиями и простыми программами.",
    courses: [
      { courseId: "python", reason: "Короткий синтаксис позволяет сосредоточиться на логике программы." },
      { courseId: "javascript", reason: "Разберёшь основы на примерах, которые пригодятся в веб-разработке." },
    ],
  },
  web: {
    title: "Создавать сайты",
    detail: "Научиться писать логику для страниц и веб-приложений.",
    experiencedFirst: "typescript",
    courses: [
      { courseId: "javascript", reason: "Освоишь язык, на котором пишут интерактивную логику в браузере." },
      { courseId: "typescript", reason: "Узнаешь, как проверять типы и находить ошибки в веб-проектах." },
    ],
  },
  backend: {
    title: "Разрабатывать серверы и API",
    detail: "Подготовиться к работе с серверной логикой и сервисами.",
    courses: [
      { courseId: "go", reason: "Познакомишься с основами Go, языка для серверных сервисов." },
      { courseId: "java", reason: "Разберёшь конструкции Java, которые пригодятся в серверных приложениях." },
      { courseId: "csharp", reason: "Получишь основу для дальнейшего знакомства с серверной разработкой на .NET." },
    ],
  },
  automation: {
    title: "Автоматизировать задачи",
    detail: "Начать писать небольшие программы для повседневных задач.",
    courses: [
      { courseId: "python", reason: "Освоишь операции с переменными и списками для будущих скриптов." },
      { courseId: "go", reason: "Изучишь основы языка, на котором пишут утилиты." },
    ],
  },
  data: {
    title: "Работать с данными и ИИ",
    detail: "Освоить программирование перед изучением анализа данных и моделей.",
    courses: [
      { courseId: "python", reason: "Начнёшь с Python, который пригодится для анализа данных и знакомства с ИИ." },
    ],
  },
  games: {
    title: "Создавать игры",
    detail: "Разобраться в коде, который пригодится для игровой логики.",
    courses: [
      { courseId: "csharp", reason: "Освоишь основы C#, прежде чем перейти к игровой разработке." },
      { courseId: "javascript", reason: "Потренируешь условия, счётчики и функции для простых браузерных игр." },
    ],
  },
} as const satisfies Record<string, Goal>;

export type LearningGoal = keyof typeof learningGoals;
export const goalIds = Object.keys(learningGoals) as LearningGoal[];

export function recommendCourses(goal: LearningGoal, level: CourseLevel) {
  const { courses, experiencedFirst }: Goal = learningGoals[goal];
  const ordered = level !== "beginner" && experiencedFirst
    ? [...courses.filter(item => item.courseId === experiencedFirst), ...courses.filter(item => item.courseId !== experiencedFirst)]
    : courses;
  return ordered.map(({ courseId, reason }) => ({
    id: courseId,
    title: courseCatalog[courseId].title,
    reason,
    lessons: getCourseLessonCount(courseId, level),
  }));
}
