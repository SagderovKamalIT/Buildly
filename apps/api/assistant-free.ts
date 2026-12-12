import { lessons } from "../client/src/learning/lessons.ts";

const freeRoutes = {
  zveno: {
    url: "https://api.zveno.ai/v1/chat/completions",
    key: process.env.ZVENOAI_API_KEY?.trim(),
  },
  openrouter: {
    url: "https://openrouter.ai/api/v1/chat/completions",
    key: process.env.OPENROUTER_API_KEY?.trim(),
  },
};

type Route = keyof typeof freeRoutes;
type Result = { answer: string } | { error: "quota" | "unavailable" | "rejected" };
const limitedUntil = new Map<Route, number>();

function pauseUntil(response: Response) {
  const header = response.headers.get("Retry-After");
  if (!header) return Date.now() + 60_000;
  const seconds = Number(header);
  const retryAt = Number.isFinite(seconds) ? Date.now() + seconds * 1000 : Date.parse(header);
  return Math.max(Date.now() + 60_000, Number.isFinite(retryAt) ? retryAt : 0);
}

export async function requestFreeAnswer(primary: Route, instructions: string, input: string): Promise<Result> {
  const alternate = primary === "zveno" ? "openrouter" : "zveno";
  const requestBody = JSON.stringify({
    model: "openrouter/free",
    max_tokens: 800,
    messages: [{ role: "system", content: instructions }, { role: "user", content: input }],
  });
  let limited = false;
  for (const route of [primary, alternate] as const) {
    const { url, key } = freeRoutes[route];
    if (!key) continue;
    if ((limitedUntil.get(route) ?? 0) > Date.now()) {
      limited = true;
      continue;
    }
    try {
      const result = await fetch(url, {
        method: "POST",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
        redirect: "error",
        signal: AbortSignal.timeout(10_000),
        body: requestBody,
      });
      if (result.status === 429) {
        limitedUntil.set(route, pauseUntil(result));
        limited = true;
      } else if (result.ok) {
        const body = await result.json() as { error?: unknown; choices?: { message?: { content?: unknown } }[] } | null;
        const content = body?.choices?.[0]?.message?.content;
        if (!body?.error && typeof content === "string" && content.trim()) return { answer: content.trim() };
      } else if (result.status === 400 || result.status === 403 || result.status === 422) {
        return { error: "rejected" };
      }
    } catch {
      continue;
    }
  }
  return { error: limited ? "quota" : "unavailable" };
}

const commonQuestions = [
  {
    question: /^(?:как (?:работают|устроены) массивы|что такое массив(?:ы)?)(?: в (?:javascript|js))?[?.!]*$/iu,
    answer: "Массив — упорядоченный список значений. Индексы начинаются с нуля: `items[0]` — первый элемент, `items[1]` — второй. Длину можно узнать через `items.length`.\n\n```javascript\nconst items = ['HTML', 'CSS', 'JavaScript'];\nconsole.log(items[1]); // CSS\n```",
  },
  {
    question: /^чем (?:`?let`? отличается от `?const`?|`?const`? отличается от `?let`?)(?: в (?:javascript|js))?[?.!]*$/iu,
    answer: "Через `let` объявляют переменную, которой можно присвоить новое значение. Переменную, объявленную через `const`, нужно сразу инициализировать, а переприсваивать её нельзя. При этом у массива или объекта, записанного в `const`, можно менять содержимое.\n\n```javascript\nlet score = 1;\nscore = 2; // допустимо\nconst skills = ['HTML'];\nskills.push('JS'); // допустимо\n```",
  },
  {
    question: /^что такое замыкание(?: в (?:javascript|js))?[?.!]*$/iu,
    answer: "Замыкание позволяет функции обращаться к переменным из области, где она была создана, даже после завершения внешней функции. Здесь `count` сохраняется между вызовами.\n\n```javascript\nfunction makeCounter() {\n  let count = 0;\n  return () => ++count;\n}\nconst next = makeCounter();\nconsole.log(next()); // 1\nconsole.log(next()); // 2\n```",
  },
];

export function getCommonCourseReply(question: string) {
  const match = commonQuestions.find(item => item.question.test(question));
  return match ? "**Из материалов курса**\n\n" + match.answer : null;
}

const topics = [
  ["variables-const", /\bconst\b/iu],
  ["variables", /переменн|\blet\b/iu],
  ["arrays", /массив|\barrays?\b/iu],
  ["functions", /функци|\b(?:function|return)\b/iu],
  ["types", /тип[ыо]|тип данных|преобразован|строк[аиу] и числ|\btypeof\b/iu],
  ["strings", /строк|\bstrings?\b/iu],
  ["logical-operators", /логическ.{1,5} оператор|&&|\|\|/iu],
  ["ternary-operator", /тернарн/iu],
  ["conditions", /услови|\b(?:if|else)\b/iu],
  ["operators", /оператор|остаток от деления/iu],
] as const;

export function getCourseReply(question: string, lessonId?: string) {
  const asksForHint = /подскаж|подсказк|ошибк|почему|не понимаю/iu.test(question);
  const topic = topics.find(([, pattern]) => pattern.test(question))?.[0];
  const lesson = lessons.find(item => item.id === (asksForHint && lessonId ? lessonId : topic));
  if (!lesson) return null;
  const label = "**Из материалов курса**";
  if (asksForHint && lessonId) return label + "\n\n" + lesson.hint;
  const example = lesson.exampleCode ? "\n\n```javascript\n" + lesson.exampleCode + "\n```" : "";
  return label + "\n\n**" + lesson.title + "**\n\n" + lesson.theory + example;
}
