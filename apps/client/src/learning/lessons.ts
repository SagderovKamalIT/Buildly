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
