export type Narration = { source: number; text: string };

const narrations: Readonly<Record<string, Narration>> = {
  variables: { source: require("../../assets/lesson-audio/variables.mp3"), text: "Привет! Я Билдли.\n\nПеременная хранит значение под именем. Например, назови запас деталей «партс» и положи туда число два.\n\nЕсли новых деталей станет больше, ключевое слово let позволит обновить запас. Попробуй собрать этот код!" },
  conditions: { source: require("../../assets/lesson-audio/conditions.mp3"), text: "Привет! Я Билдли.\n\nПредставь дверь мастерской. Мы откроем её, только если температура ниже тридцати градусов.\n\nКлючевое слово if проверяет условие. Если оно верно, выполняется код в фигурных скобках. Теперь собери эту проверку." },
  arrays: { source: require("../../assets/lesson-audio/arrays.mp3"), text: "Привет! Я Билдли.\n\nПредставь ящик с инструментами. Массив хранит инструменты по порядку, и у каждого есть свой номер. В JavaScript нумерация начинается с нуля.\n\nЗначит, первый инструмент находится под индексом ноль, а третий — под индексом два. Попробуй достать оба!" },
};

export function getLessonNarration(lessonId: string): Narration | undefined {
  return Object.hasOwn(narrations, lessonId) ? narrations[lessonId] : undefined;
}
