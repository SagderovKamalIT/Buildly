import { additionalTopics } from "./additional-topics.ts";
import { csharpLessons, goLessons, javaLessons, pythonLessons, typescriptLessons } from "./additional-courses.ts";
import { courseLevelIds, getCourseLevel } from "./course-levels.ts";
import type { CourseLevel, CourseSelection } from "./course-levels.ts";
import { higherLevels } from "./higher-levels.ts";

export type Lesson = {
  id: string;
  title: string;
  theory: string;
  code: string;
  question: string;
  options: readonly string[];
  correct: number;
  hint: string;
  explanation: string;
  exampleCode?: string;
  walkthrough?: readonly string[];
};

export const variableLessons: readonly Lesson[] = [
  {
    id: "variables",
    title: "Знакомство с let",
    theory: "Переменная связывает имя со значением. Вместо того чтобы записывать число в каждом месте программы, можно обратиться к нему по имени.",
    exampleCode: "let level = 1;\nlevel = 2;\nconsole.log(level);",
    code: "let score = 2;\nscore = 5;\nconsole.log(score);",
    question: "Какое значение появится в консоли?",
    options: ["2", "5", "undefined", "Будет ошибка"],
    correct: 1,
    hint: "Посмотри на последнее присваивание перед вызовом console.log.",
    explanation: "Сначала score получает 2, затем присваивание заменяет значение на 5.",
    walkthrough: [
      "let level = 1 объявляет переменную level и задаёт ей начальное значение 1.",
      "level = 2 меняет значение уже существующей переменной. Повторять let здесь не нужно.",
    ],
  },
  {
    id: "variables-assignment",
    title: "Меняем значение",
    theory: "Присваивание вычисляет выражение справа от знака = и сохраняет результат в переменную слева.",
    exampleCode: "let coins = 10;\ncoins = coins + 2;\nconsole.log(coins);",
    code: "let points = 4;\npoints = points + 3;\nconsole.log(points);",
    question: "Какое значение хранится в points после присваивания?",
    options: ["4", "3", "7", "43"],
    correct: 2,
    hint: "Прочитай старое значение points, прибавь 3 и только потом замени старое значение.",
    explanation: "Справа points ещё равно 4. Сумма 4 + 3 даёт 7, и именно 7 записывается в points.",
    walkthrough: ["До присваивания coins равно 10.", "Правая часть вычисляется первой: 10 + 2 даёт 12. Затем переменная получает новое значение."],
  },
  {
    id: "variables-const",
    title: "Когда нужен const",
    theory: "const объявляет переменную с начальным значением, которой нельзя присвоить другое значение. Используй const, если переприсваивание не понадобится.",
    exampleCode: 'const city = "Казань";\ncity = "Уфа";',
    code: 'const course = "JavaScript";\ncourse = "Python";\nconsole.log(course);',
    question: "Что произойдёт при запуске примера?",
    options: ['Выведется "JavaScript"', 'Выведется "Python"', "Будет ошибка при присваивании", "Переменная станет пустой"],
    correct: 2,
    hint: "Вторая строка пытается заменить значение course, объявленной через const.",
    explanation: "После объявления через const переприсваивание запрещено, поэтому программа остановится до console.log.",
    walkthrough: ["В первой строке city сразу получает начальное значение.", "Вторая строка вызывает ошибку. Если город должен меняться, подойдёт let."],
  },
  {
    id: "variables-names",
    title: "Имена переменных",
    theory: "Имя должно подсказывать смысл значения. В JavaScript можно начать имя с буквы, знака _ или $. Цифры можно использовать после первого символа.",
    exampleCode: "const age2 = 21;\nlet playerScore = 0;",
    code: "let currentLevel = 1;",
    question: "Какое из этих имён можно использовать для переменной?",
    options: ["2score", "total-score", "totalScore", "let"],
    correct: 2,
    hint: "Ищи имя без начальной цифры и дефиса, которое не является ключевым словом JavaScript.",
    explanation: "totalScore — допустимое имя, в котором два слова склеены в стиле camelCase. Дефис означает вычитание, а let зарезервировано.",
    walkthrough: ["age2 допустимо, потому что цифра стоит после буквы.", "В playerScore новое слово начинается с заглавной буквы. JavaScript различает playerScore и playerscore."],
  },
  {
    id: "variables-review",
    title: "Практика с переменными",
    theory: "Заранее реши, какие значения останутся прежними, а какие будут обновляться. Например, размер бонуса можно зафиксировать, а текущий счёт — менять.",
    exampleCode: "const reward = 2;\nlet coins = 4;\ncoins = coins + reward;\nconsole.log(coins);",
    code: "const bonus = 3;\nlet score = 2;\nscore = score + bonus;\nconsole.log(score);",
    question: "Какие значения будут у score и bonus после обновления?",
    options: ["score = 5, bonus = 3", "score = 2, bonus = 5", "score = 5, bonus = 5", "score = 2, bonus = 3"],
    correct: 0,
    hint: "Посмотри, какая переменная стоит слева от знака = в третьей строке.",
    explanation: "score получает 2 + 3, то есть 5. bonus только читается и по-прежнему равен 3.",
    walkthrough: ["reward — фиксированное значение, поэтому используем const.", "coins должен меняться, поэтому используем let. Выражение обновляет только coins."],
  },
];

const introductoryLessons: readonly Lesson[] = [
  {
    id: "types",
    title: "Строки и числа",
    theory: "Когда один из операндов + является строкой, числа преобразуются в строки.",
    code: 'console.log("7" + 2);',
    question: "Что выведет этот код?",
    options: ['Число 9', 'Строку "9"', 'Строку "72"', 'Число 72'],
    correct: 2,
    hint: "Кавычки вокруг 7 задают строковый тип.",
    explanation: 'Оператор + преобразует 2 в строку и склеивает "7" с "2".',
  },
  {
    id: "operators",
    title: "Операторы",
    theory: "Оператор % возвращает остаток от деления.",
    code: "const total = 17;\nconsole.log(total % 5);",
    question: "Какое число появится в консоли?",
    options: ["3", "3,4", "2", "0"],
    correct: 2,
    hint: "Вычти из 17 наибольшее кратное 5, которое не превышает 17.",
    explanation: "17 = 3 × 5 + 2. Оператор % возвращает остаток 2.",
  },
  {
    id: "strings",
    title: "Строки",
    theory: "Метод slice(start, end) извлекает часть строки. Индекс start включён, а end исключён.",
    code: 'const language = "JavaScript";\nconsole.log(language.slice(0, 4));',
    question: "Какую строку выведет программа?",
    options: ["Jav", "Java", "JavaS", "Script"],
    correct: 1,
    hint: "Начальный индекс равен 0. Последним в результат попадёт символ с индексом 3.",
    explanation: "Индексы 0, 1, 2 и 3 соответствуют буквам J, a, v и a. Индекс 4 исключён.",
  },
  {
    id: "logical-operators",
    title: "Логические операторы",
    theory: "Для булевых значений оператор && возвращает true, когда оба условия истинны.",
    code: "const hasAccess = true;\nconst isPaused = true;\nconsole.log(hasAccess && !isPaused);",
    question: "Что выведет программа?",
    options: ["true", "undefined", "Будет ошибка", "false"],
    correct: 3,
    hint: "Сначала вычисли !isPaused, затем примени &&.",
    explanation: "!isPaused равно false. Выражение true && false возвращает false.",
  },
  {
    id: "conditions",
    title: "Условия",
    theory: "Условие if выполняет свой блок только при истинном выражении.",
    code: 'const xp = 10;\nif (xp > 10) {\n  console.log("Бонус");\n} else {\n  console.log("Дальше");\n}',
    question: "Какая ветка выполнится?",
    options: ["Бонус", "Дальше", "Обе", "Ни одна"],
    correct: 1,
    hint: "Сравни > и >= при равных значениях.",
    explanation: "10 не больше 10. Условие ложно, поэтому выполняется блок else.",
  },
  {
    id: "ternary-operator",
    title: "Тернарный оператор",
    theory: "В выражении условие ? значение1 : значение2 выбирается первое значение при истинном условии и второе при ложном.",
    code: 'const score = 7;\nconst result = score >= 8 ? "Пройдено" : "Попробуй ещё";\nconsole.log(result);',
    question: "Что появится в консоли?",
    options: ["Попробуй ещё", "Пройдено", "true", "7"],
    correct: 0,
    hint: "Проверь, выполняется ли условие 7 >= 8.",
    explanation: "Условие ложно, поэтому выбирается значение после двоеточия — «Попробуй ещё».",
  },
  {
    id: "arrays",
    title: "Массивы",
    theory: "Индекс первого элемента массива равен 0.",
    code: 'const skills = ["HTML", "CSS", "JavaScript"];\nconsole.log(skills[1]);',
    question: "Какой элемент появится в консоли?",
    options: ["JavaScript", "HTML", "undefined", "CSS"],
    correct: 3,
    hint: "Индекс 1 указывает на второй элемент.",
    explanation: "HTML имеет индекс 0, CSS — 1, JavaScript — 2.",
  },
  {
    id: "functions",
    title: "Функции",
    theory: "return возвращает вычисленное значение из функции в место её вызова.",
    code: "function double(value) {\n  return value * 2;\n}\nconsole.log(double(4) + 1);",
    question: "Что выведет console.log?",
    options: ["9", "8", "10", "undefined"],
    correct: 0,
    hint: "Сначала вычисли результат double(4), затем прибавь 1.",
    explanation: "double(4) возвращает 8. После прибавления 1 получается 9.",
  },
];

export const lessonXp = 20;

export type LessonModule = { id: string; title: string; steps: readonly Lesson[] };

export const lessonModules: readonly LessonModule[] = [
  { id: "variables", title: "Переменные", steps: variableLessons },
  ...introductoryLessons.map(lesson => {
    const topic = additionalTopics[lesson.id];
    return { id: lesson.id, title: topic.title, steps: [{ ...lesson, ...topic.opening }, ...topic.steps] };
  }),
];

export const lessons = lessonModules.flatMap(module => module.steps);

export const courseCatalog = {
  javascript: { id: "javascript", title: "JavaScript", modules: lessonModules, lessons },
  python: {
    id: "python", title: "Python",
    modules: [{ id: "python-basics", title: "Основы Python", steps: pythonLessons }],
    lessons: pythonLessons,
  },
  typescript: {
    id: "typescript", title: "TypeScript",
    modules: [{ id: "typescript-basics", title: "Основы TypeScript", steps: typescriptLessons }],
    lessons: typescriptLessons,
  },
  java: {
    id: "java", title: "Java",
    modules: [{ id: "java-basics", title: "Основы Java", steps: javaLessons }],
    lessons: javaLessons,
  },
  csharp: {
    id: "csharp", title: "C#",
    modules: [{ id: "csharp-basics", title: "Основы C#", steps: csharpLessons }],
    lessons: csharpLessons,
  },
  go: {
    id: "go", title: "Go",
    modules: [{ id: "go-basics", title: "Основы Go", steps: goLessons }],
    lessons: goLessons,
  },
} as const;

export type CourseId = keyof typeof courseCatalog;
export const availableCourses = Object.values(courseCatalog);

export function getCourseModules(courseId: CourseId, level: CourseLevel): readonly LessonModule[] {
  if (level === "beginner") return courseCatalog[courseId].modules;
  const { title, steps } = higherLevels[courseId][level];
  return [{ id: `${courseId}-${level}`, title, steps }];
}

function getCourseLessons(courseId: CourseId, level: CourseLevel): readonly Lesson[] {
  return level === "beginner" ? courseCatalog[courseId].lessons : higherLevels[courseId][level].steps;
}

const tracks = availableCourses.flatMap(({ id }) =>
  courseLevelIds.map(level => ({ courseId: id, level, modules: getCourseModules(id, level), lessons: getCourseLessons(id, level) })),
);
export const allLessons = tracks.flatMap(track => track.lessons);
const allModules = tracks.flatMap(track => track.modules);
export const defaultCourseSelection: CourseSelection = { courseId: "javascript", level: "beginner" };

export function getCourse(id: string | null | undefined) {
  return id && Object.hasOwn(courseCatalog, id) ? courseCatalog[id as CourseId] : undefined;
}

export function getLessonCourse(lessonId: string) {
  return courseCatalog[getLessonTrack(lessonId).courseId];
}

export function getLessonTrack(lessonId: string): CourseSelection {
  const track = tracks.find(item => item.lessons.some(lesson => lesson.id === lessonId));
  return track ? { courseId: track.courseId, level: track.level } : defaultCourseSelection;
}

export function resolveCourseSelection(course: string | null | undefined, level: string | undefined, fallback = defaultCourseSelection): CourseSelection {
  const requested = getCourse(course);
  return { courseId: requested?.id ?? fallback.courseId, level: getCourseLevel(level) ?? (requested ? "beginner" : fallback.level) };
}

export function readCourseSelection(stored: string | null): CourseSelection {
  if (!stored?.startsWith("{")) return resolveCourseSelection(stored, undefined);
  try {
    const saved: unknown = JSON.parse(stored);
    if (saved && typeof saved === "object" && "courseId" in saved && typeof saved.courseId === "string" && getCourse(saved.courseId)) {
      return resolveCourseSelection(saved.courseId, "level" in saved && typeof saved.level === "string" ? saved.level : undefined);
    }
  } catch {
    return defaultCourseSelection;
  }
  return defaultCourseSelection;
}

export function getLessonModule(lessonId: string) {
  return allModules.find(module => module.steps.some(lesson => lesson.id === lessonId));
}

export function getLessonPrerequisites(lessonId: string): readonly string[] {
  const steps = getLessonModule(lessonId)?.steps ?? [];
  const index = steps.findIndex(lesson => lesson.id === lessonId);
  return index > 0 ? steps.slice(0, index).map(lesson => lesson.id) : [];
}

export function isLessonUnlocked(lessonId: string, completed: readonly string[]) {
  return completed.includes(lessonId) || getLessonPrerequisites(lessonId).every(id => completed.includes(id));
}

export function findNextLesson(completed: readonly string[], courseId: CourseId = "javascript", level: CourseLevel = "beginner") {
  return getCourseLessons(courseId, level).find(lesson => !completed.includes(lesson.id));
}

export function countCourseLessons(completed: readonly string[], courseId: CourseId, level: CourseLevel = "beginner") {
  return getCourseLessons(courseId, level).filter(lesson => completed.includes(lesson.id)).length;
}

export function getCourseLessonCount(courseId: CourseId, level: CourseLevel) {
  return getCourseLessons(courseId, level).length;
}

export function completeLesson(completed: readonly string[], lesson: Lesson, answer: number) {
  if (answer !== lesson.correct || completed.includes(lesson.id)) return completed;
  return [...completed, lesson.id];
}

export function readProgress(value: string | null): readonly string[] {
  try {
    const parsed: unknown = JSON.parse(value ?? "[]");
    if (Array.isArray(parsed)) {
      return allLessons.filter(lesson => parsed.includes(lesson.id)).map(lesson => lesson.id);
    }
  } catch {
    return [];
  }
  return [];
}
