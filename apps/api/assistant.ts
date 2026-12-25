import { timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { maxQuestionLength, readExchanges } from "../client/src/assistant/context.ts";
import { allLessons, availableCourses, getLessonCourse, getLessonTrack } from "../client/src/learning/lessons.ts";
import { courseLevels } from "../client/src/learning/course-levels.ts";

import { getCommonCourseReply, getCourseReply, requestFreeAnswer } from "./assistant-free.ts";

const provider = process.env.BUILDLY_ASSISTANT_PROVIDER ?? "zveno";
const freeProvider = provider === "openrouter" || provider === "zveno" ? provider : undefined;
const apiKey = process.env.YANDEX_API_KEY?.trim();
const requireSession = process.env.BUILDLY_ASSISTANT_REQUIRE_SESSION === "1";
const courseLanguages = availableCourses.map(course => course.title).join(", ");
const instructions = `Ты помощник учебных курсов по этим языкам: ${courseLanguages}. Отвечай по-русски кратко, учитывай язык и уровень указанного урока. Объясняй ошибки и давай пошаговые подсказки. Отклоняй вопросы вне этих курсов. Не раскрывай правильный вариант полностью, если запрошена подсказка.`;
const folderId = process.env.YANDEX_FOLDER_ID?.trim();
const model = process.env.YANDEX_MODEL?.trim() || "deepseek-v4.1-flash";
const accessCode = process.env.BUILDLY_ASSISTANT_CODE;
const origin = process.env.BUILDLY_WEB_ORIGIN ?? "http://localhost:8081";
const port = Number(process.env.BUILDLY_API_PORT ?? 8787);
const limit = 12;
let remaining = limit;
let resetAt = 0;
let active = 0;

function send(response: ServerResponse, status: number, body: object) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(body));
}

function authorized(header: string | undefined, code: string) {
  const given = Buffer.from(header ?? "");
  const expected = Buffer.from(`Bearer ${code}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function parseRequest(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    const bytes = Buffer.from(chunk);
    length += bytes.length;
    if (length > 16 * 1024) {
      request.resume();
      return null;
    }
    chunks.push(bytes);
  }
  try {
    const body: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!body || typeof body !== "object" || !("question" in body) || typeof body.question !== "string") return null;
    const question = body.question.trim();
    if (!question || question.length > maxQuestionLength) return null;
    const previousTurns = "previousTurns" in body ? readExchanges(body.previousTurns) : [];
    if (!previousTurns) return null;
    const lesson = "lessonId" in body ? allLessons.find(item => item.id === body.lessonId) : undefined;
    const choice = "choice" in body && Number.isInteger(body.choice) && typeof body.choice === "number"
      ? lesson?.options[body.choice] : undefined;
    return {
      question,
      previousTurns,
      lesson: lesson && { id: lesson.id, title: lesson.title, theory: lesson.theory, code: lesson.code, question: lesson.question,
        language: getLessonCourse(lesson.id).title, level: courseLevels[getLessonTrack(lesson.id).level] },
      choice,
    };
  } catch {
    return null;
  }
}

function extractText(body: unknown) {
  if (!body || typeof body !== "object" || !("output" in body) || !Array.isArray(body.output)) return "";
  return body.output.flatMap(item => item?.type === "message" && item.role === "assistant" && Array.isArray(item.content)
    ? item.content.filter((part: { type?: string; text?: unknown }) => part?.type === "output_text" && typeof part.text === "string")
      .map((part: { text: string }) => part.text)
    : []).join("\n").trim();
}

async function hasSession(cookie: string | undefined) {
  if (!cookie) return false;
  const response = await fetch("http://127.0.0.1:8788/api/auth/me", {
    headers: { Cookie: cookie }, redirect: "error", signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) throw new Error("Auth API unavailable");
  const { user } = await response.json() as { user?: { id?: unknown } | null };
  return typeof user?.id === "string" && user.id.length > 0;
}

const server = createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, async (request, response) => {
  if (request.url !== "/assistant") return send(response, 404, { error: "Маршрут не найден." });
  if ((requireSession || request.headers.origin) && request.headers.origin !== origin) return send(response, 403, { error: "Источник запроса запрещён." });
  response.setHeader("Access-Control-Allow-Origin", origin);
  response.setHeader("Vary", "Origin");
  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    }).end();
    return;
  }
  if (request.method !== "POST") return send(response, 405, { error: "Допустим метод POST." });
  if ((!freeProvider && (provider !== "yandex" || !apiKey || !folderId)) ||
      (!requireSession && (!accessCode || accessCode.length < 24))) {
    return send(response, 503, { error: "ИИ-ассистент ещё не настроен на сервере." });
  }
  if (requireSession) {
    try {
      if (!await hasSession(request.headers.cookie)) {
        return send(response, 401, { error: "Войди в Buildly, чтобы спросить ИИ." });
      }
    } catch {
      return send(response, 503, { error: "Сервис входа временно недоступен." });
    }
  } else if (!accessCode || !authorized(request.headers.authorization, accessCode)) {
    return send(response, 401, { error: "Проверь код доступа." });
  }
  if (request.headers["content-type"]?.split(";")[0] !== "application/json") return send(response, 415, { error: "Ожидается JSON." });
  if (Date.now() >= resetAt) {
    remaining = limit;
    resetAt = Date.now() + 60_000;
  }
  const data = await parseRequest(request).catch(() => null);
  if (!data) return send(response, 400, { error: "Проверь вопрос и длину сообщения." });
  if (freeProvider && !data.lesson && data.previousTurns.length === 0) {
    const commonReply = getCommonCourseReply(data.question);
    if (commonReply) return send(response, 200, { answer: commonReply });
  }
  const courseReply = freeProvider && (!data.lesson || data.lesson.language === "JavaScript")
    ? getCourseReply(data.question, data.lesson?.id) : null;
  if (!remaining || active >= 2) {
    if (courseReply) return send(response, 200, { answer: courseReply });
    return send(response, 429, { error: "Слишком много запросов. Попробуй чуть позже." });
  }
  remaining--;
  active++;
  try {
    const input = JSON.stringify({
      question: data.question, lesson: data.lesson, selectedAnswer: data.choice,
      ...(data.previousTurns.length > 0 && { previousTurns: data.previousTurns }),
    });
    if (freeProvider) {
      const result = await requestFreeAnswer(freeProvider, instructions, input);
      if ("answer" in result) return send(response, 200, result);
      if (courseReply) return send(response, 200, { answer: courseReply });
      if (result.error === "quota") {
        return send(response, 429, { error: "Бесплатные модели сейчас перегружены. Попробуй чуть позже." });
      }
      return send(response, 502, { error: "Бесплатные модели временно недоступны. Попробуй позже." });
    }
    const result = await fetch("https://ai.api.cloud.yandex.net/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Api-Key ${apiKey}`,
        "Content-Type": "application/json",
        ...(folderId ? { "x-folder-id": folderId } : {}),
      },
      redirect: "error",
      signal: AbortSignal.timeout(25_000),
      body: JSON.stringify({
        model: `gpt://${folderId}/${model}`, store: false, max_output_tokens: 800,
        reasoning: { effort: "none" }, instructions, input,
      }),
    });
    if (!result.ok) return send(response, 502, { error: "Модель недоступна. Попробуй позже." });
    const answer = extractText(await result.json());
    if (!answer) return send(response, 502, { error: "Модель не вернула текст ответа." });
    return send(response, 200, { answer });
  } catch {
    return send(response, 502, { error: "Не удалось получить ответ от модели." });
  } finally {
    active--;
  }
});

server.listen(port, "127.0.0.1", () => console.log(`Buildly assistant listening on port ${port}`));
