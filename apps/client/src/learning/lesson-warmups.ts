export type LessonWarmup = {
  instruction: string;
  lines: readonly string[];
  options: readonly string[];
  answers: readonly string[];
  hint: string;
  output: string;
};

const warmups: Readonly<Record<string, LessonWarmup>> = {
  variables: {
    instruction: "Робот нашёл ещё три детали. Собери код, чтобы обновить его запас.",
    lines: ["{0} parts = 2;", "parts = parts {1} 3;", "console.log(parts);"],
    options: ["const", "+", "let", "-"],
    answers: ["let", "+"],
    hint: "Запас меняется, поэтому выбери let. Новые детали прибавляются.",
    output: "5",
  },
  conditions: {
    instruction: "Открой мастерскую, только если температура ниже 30 градусов.",
    lines: ["const temperature = 24;", "{0} (temperature {1} 30) {", '  console.log("Открыто");', "}"],
    options: [">", "else", "<", "if"],
    answers: ["if", "<"],
    hint: "Блок начинается с if. Знак «меньше» направлен остриём к меньшему значению.",
    output: "Открыто",
  },
  arrays: {
    instruction: "Возьми первый и последний инструменты из ящика.",
    lines: ['const kit = ["Молоток", "Ключ", "Отвёртка"];', "console.log(kit[{0}]);", "console.log(kit[{1}]);"],
    options: ["1", "3", "0", "2"],
    answers: ["0", "2"],
    hint: "Первый индекс равен нулю. У трёх элементов индексы 0, 1 и 2.",
    output: "Молоток\nОтвёртка",
  },
};

export function getLessonWarmup(lessonId: string): LessonWarmup | undefined {
  return Object.hasOwn(warmups, lessonId) ? warmups[lessonId] : undefined;
}

export function isWarmupCorrect(warmup: LessonWarmup, choices: readonly (string | undefined)[]) {
  return choices.length === warmup.answers.length && warmup.answers.every((answer, index) => choices[index] === answer);
}
