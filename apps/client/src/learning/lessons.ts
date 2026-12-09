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
};

export const lessons: readonly Lesson[] = [
  {
    id: "variables",
    title: "Переменные",
    theory: "let объявляет переменную, которой можно присвоить новое значение.",
    code: "let score = 2;\nscore = 5;\nconsole.log(score);",
    question: "Какое значение появится в консоли?",
    options: ["2", "5", "undefined", "Будет ошибка"],
    correct: 1,
    hint: "Посмотри на последнее присваивание перед вызовом console.log.",
    explanation: "Сначала score получает 2, затем присваивание заменяет значение на 5.",
  },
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

export function findNextLesson(completed: readonly string[]) {
  return lessons.find(lesson => !completed.includes(lesson.id));
}

export function completeLesson(completed: readonly string[], lesson: Lesson, answer: number) {
  if (answer !== lesson.correct || completed.includes(lesson.id)) return completed;
  return [...completed, lesson.id];
}

export function readProgress(value: string | null): readonly string[] {
  try {
    const parsed: unknown = JSON.parse(value ?? "[]");
    if (Array.isArray(parsed)) {
      return lessons.filter(lesson => parsed.includes(lesson.id)).map(lesson => lesson.id);
    }
  } catch {
    return [];
  }
  return [];
}
