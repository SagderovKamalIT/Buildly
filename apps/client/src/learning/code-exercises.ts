import { additionalTopics } from "./additional-topics.ts";
import { csharpLessons, goLessons, javaLessons, pythonLessons, typescriptLessons } from "./additional-courses.ts";
import { higherLevels } from "./higher-levels.ts";
import type { Lesson } from "./lessons.ts";

export const maxCodeLength = 500;

export type CodeExercise = {
  title: string;
  instruction: string;
  hint: string;
  explanation: string;
  pattern: RegExp;
  starter?: string;
};

export type PracticeLesson = Lesson & { exercise: CodeExercise };

const exercises: Partial<Record<string, CodeExercise>> = {
  ...Object.fromEntries([...pythonLessons, ...typescriptLessons, ...javaLessons, ...csharpLessons, ...goLessons,
    ...Object.values(higherLevels).flatMap(({ intermediate, advanced }) => [...intermediate.steps, ...advanced.steps])]
    .map(({ id, exercise }) => [id, exercise])),
  variables: {
    title: "Создай переменную",
    instruction: 'Объяви переменную name с помощью let и присвой ей строку "Buildly".',
    hint: "После let укажи имя, затем знак = и значение в одинарных или двойных кавычках.",
    explanation: 'let объявляет переменную name. Справа от знака = стоит строковое значение "Buildly".',
    pattern: /^\s*let\s+name\s*=\s*(["'])Buildly\1\s*;?\s*$/u,
  },
  "variables-assignment": {
    title: "Обнови счёт",
    starter: "let points = 4;",
    instruction: "Прибавь к текущему points число 3 и сохрани результат обратно в points.",
    hint: "Слева и справа от = используется points. Справа к нему прибавляется 3.",
    explanation: "points = points + 3 берёт прежнее значение, вычисляет сумму и записывает результат.",
    pattern: /^\s*points\s*=\s*points\s*\+\s*3\s*;?\s*$/u,
  },
  "variables-const": {
    title: "Зафиксируй название",
    instruction: 'Объяви const course и присвой ему строку "JavaScript".',
    hint: "Начни с const, затем укажи имя course и начальное значение в кавычках.",
    explanation: "const course связывает имя course со строкой. Переприсвоить её нельзя.",
    pattern: /^\s*const\s+course\s*=\s*(["'])JavaScript\1\s*;?\s*$/u,
  },
  "variables-names": {
    title: "Дай переменной понятное имя",
    instruction: "Объяви let totalScore и присвой ей число 0.",
    hint: "Используй totalScore с заглавной S. Число 0 запиши без кавычек.",
    explanation: "Имя totalScore читается как «общий счёт» и записано в стиле camelCase.",
    pattern: /^\s*let\s+totalScore\s*=\s*0\s*;?\s*$/u,
  },
  "variables-review": {
    title: "Начисли бонус",
    starter: "const bonus = 3;\nlet score = 2;",
    instruction: "Прибавь bonus к score. Результат сохрани в score.",
    hint: "Используй score в левой части присваивания. Справа сложи score и bonus.",
    explanation: "Переменная score меняется, а const bonus используется как фиксированное значение.",
    pattern: /^\s*score\s*=\s*(?:score\s*\+\s*bonus|bonus\s*\+\s*score)\s*;?\s*$/u,
  },
  types: {
    title: "Определи тип значения",
    instruction: "Дополни пример вызовом console.log. Выведи тип score с помощью typeof.",
    starter: 'const score = "7";',
    hint: "Внутри console.log напиши typeof, затем имя переменной.",
    explanation: 'typeof score возвращает "string", потому что число записано в кавычках.',
    pattern: /^\s*console\s*\.\s*log\s*\(\s*typeof(?:\s+score|\s*\(\s*score\s*\))\s*\)\s*;?\s*$/u,
  },
  operators: {
    title: "Найди остаток",
    instruction: "Выведи в console.log остаток от деления total на 5. Используй оператор %.",
    starter: "const total = 17;",
    hint: "В выражении с % делимое записывается слева, делитель справа.",
    explanation: "total % 5 возвращает 2, поскольку 17 = 3 × 5 + 2.",
    pattern: /^\s*console\s*\.\s*log\s*\(\s*total\s*%\s*5\s*\)\s*;?\s*$/u,
  },
  strings: {
    title: "Возьми начало строки",
    instruction: "Дополни пример вызовом console.log. Выведи первые четыре символа language с помощью slice.",
    starter: 'const language = "JavaScript";',
    hint: "Передай в slice индекс начала 0 и индекс конца 4. Конечный индекс не входит в результат.",
    explanation: "language.slice(0, 4) возвращает Java, а console.log выводит эту строку.",
    pattern: /^\s*console\s*\.\s*log\s*\(\s*language\s*\.\s*slice\s*\(\s*0\s*,\s*4\s*\)\s*\)\s*;?\s*$/u,
  },
  "logical-operators": {
    title: "Проверь доступ",
    instruction: "Выведи в console.log результат проверки: доступ есть и пауза выключена. Используй hasAccess, isPaused, && и !.",
    starter: "const hasAccess = true;\nconst isPaused = true;",
    hint: "Запиши hasAccess слева от &&, а справа инвертируй isPaused.",
    explanation: "!isPaused равно false, поэтому hasAccess && !isPaused возвращает false.",
    pattern: /^\s*console\s*\.\s*log\s*\(\s*hasAccess\s*&&\s*!\s*isPaused\s*\)\s*;?\s*$/u,
  },
  conditions: {
    title: "Выведи бонус при условии",
    instruction: 'Напиши блок if. Если xp больше 10, выведи строку "Бонус" через console.log.',
    starter: "const xp = 10;",
    hint: "После if запиши сравнение в круглых скобках и заключи вызов console.log в фигурные скобки.",
    explanation: "При xp = 10 условие xp > 10 ложно. Блок if пропускается, и консоль остаётся пустой.",
    pattern: /^\s*if\s*\(\s*xp\s*>\s*10\s*\)\s*\{\s*console\s*\.\s*log\s*\(\s*(["'])Бонус\1\s*\)\s*;?\s*\}\s*;?\s*$/u,
  },
  "ternary-operator": {
    title: "Выбери текст по условию",
    instruction: 'Объяви const result. Тернарным оператором присвой "Пройдено", если score не меньше 8, и "Попробуй ещё" в остальных случаях.',
    starter: "const score = 7;",
    hint: "После = запиши сравнение, затем ? и строку для истинного условия, затем : и строку для ложного.",
    explanation: '7 меньше 8, поэтому условие score >= 8 ложно и result получает строку "Попробуй ещё".',
    pattern: /^\s*const\s+result\s*=\s*score\s*>=\s*8\s*\?\s*(["'])Пройдено\1\s*:\s*(["'])Попробуй ещё\2\s*;?\s*$/u,
  },
  arrays: {
    title: "Найди второй элемент",
    instruction: "Дополни пример вызовом console.log. Выведи второй элемент skills по индексу.",
    starter: 'const skills = ["HTML", "CSS", "JavaScript"];',
    hint: "Первый элемент имеет индекс 0. Для второго используй квадратные скобки и индекс 1.",
    explanation: "skills[1] выбирает второй элемент массива, CSS. console.log выводит его.",
    pattern: /^\s*console\s*\.\s*log\s*\(\s*skills\s*\[\s*1\s*\]\s*\)\s*;?\s*$/u,
  },
  functions: {
    title: "Удвой значение",
    instruction: "Объяви функцию double с параметром value. В блоке функции верни value, умноженное на 2.",
    hint: "Используй function double(value), затем фигурные скобки и выражение return.",
    explanation: "return value * 2 передаёт удвоенное значение туда, откуда вызвали функцию.",
    pattern: /^\s*function\s+double\s*\(\s*value\s*\)\s*\{\s*return[^\S\r\n\u2028\u2029]+value\s*\*\s*2\s*;?\s*\}\s*;?\s*$/u,
  },
};

export function getCodeExercise(lessonId: string) {
  if (Object.hasOwn(exercises, lessonId)) return exercises[lessonId];
  return Object.values(additionalTopics).flatMap(topic => topic.steps).find(step => step.id === lessonId)?.exercise;
}

export function checkCodeExercise(lessonId: string, source: string) {
  return source.length <= maxCodeLength && (getCodeExercise(lessonId)?.pattern.test(source) ?? false);
}

export type LessonPractice = { answer: number; source: string };

export function checkLessonPractice(lesson: Lesson, { answer, source }: LessonPractice) {
  return answer === lesson.correct && checkCodeExercise(lesson.id, source);
}
