export const maxCodeLength = 500;

type CodeExercise = {
  title: string;
  instruction: string;
  hint: string;
  explanation: string;
  pattern: RegExp;
  starter?: string;
};

const exercises: Partial<Record<string, CodeExercise>> = {
  variables: {
    title: "Создай переменную",
    instruction: 'Объяви переменную name с помощью let и присвой ей строку "Buildly".',
    hint: "После let укажи имя, затем знак = и значение в одинарных или двойных кавычках.",
    explanation: 'let объявляет переменную name. Справа от знака = стоит строковое значение "Buildly".',
    pattern: /^\s*let\s+name\s*=\s*(["'])Buildly\1\s*;?\s*$/u,
  },
  strings: {
    title: "Возьми начало строки",
    instruction: "Дополни пример вызовом console.log. Выведи первые четыре символа language с помощью slice.",
    starter: 'const language = "JavaScript";',
    hint: "Передай в slice индекс начала 0 и индекс конца 4. Конечный индекс не входит в результат.",
    explanation: "language.slice(0, 4) возвращает Java, а console.log выводит эту строку.",
    pattern: /^\s*console\s*\.\s*log\s*\(\s*language\s*\.\s*slice\s*\(\s*0\s*,\s*4\s*\)\s*\)\s*;?\s*$/u,
  },
  arrays: {
    title: "Найди второй элемент",
    instruction: "Дополни пример вызовом console.log. Выведи второй элемент skills по индексу.",
    starter: 'const skills = ["HTML", "CSS", "JavaScript"];',
    hint: "Первый элемент имеет индекс 0. Для второго используй квадратные скобки и индекс 1.",
    explanation: "skills[1] выбирает второй элемент массива, CSS. console.log выводит его.",
    pattern: /^\s*console\s*\.\s*log\s*\(\s*skills\s*\[\s*1\s*\]\s*\)\s*;?\s*$/u,
  },
};

export function getCodeExercise(lessonId: string) {
  return Object.hasOwn(exercises, lessonId) ? exercises[lessonId] : undefined;
}

export function checkCodeExercise(lessonId: string, source: string) {
  return source.length <= maxCodeLength && (getCodeExercise(lessonId)?.pattern.test(source) ?? false);
}
