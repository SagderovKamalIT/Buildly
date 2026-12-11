import { timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { maxQuestionLength, readExchanges } from "../client/src/assistant/context.ts";
import { lessons } from "../client/src/learning/lessons.ts";

const provider = process.env.BUILDLY_ASSISTANT_PROVIDER ?? "zveno";
const apiKey = (provider === "openrouter" ? process.env.OPENROUTER_API_KEY :
  provider === "zveno" ? process.env.ZVENOAI_API_KEY : process.env.YANDEX_API_KEY)?.trim();
const freeProviders = {
  openrouter: { url: "https://openrouter.ai/api/v1/chat/completions", model: "qwen/qwen3-coder:free" },
  zveno: { url: "https://api.zveno.ai/v1/chat/completions", model: "openrouter/free" },
};
const freeProvider = provider === "openrouter" || provider === "zveno" ? freeProviders[provider] : undefined;
const requireSession = process.env.BUILDLY_ASSISTANT_REQUIRE_SESSION === "1";
const instructions = "Ты помощник курса JavaScript для новичков. Отвечай по-русски кратко. Объясняй ошибки и давай пошаговые подсказки. Отклоняй вопросы вне JavaScript. Не раскрывай правильный вариант полностью, если запрошена подсказка.";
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
    const lesson = "lessonId" in body ? lessons.find(item => item.id === body.lessonId) : undefined;
    const choice = "choice" in body && Number.isInteger(body.choice) && typeof body.choice === "number"
      ? lesson?.options[body.choice] : undefined;
    return {
      question,
      previousTurns,
      lesson: lesson && { id: lesson.id, title: lesson.title, theory: lesson.theory, code: lesson.code, question: lesson.question },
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

function extractChatText(body: unknown) {
  const response = body as { choices?: { message?: { content?: unknown } }[] } | null;
  const content = response?.choices?.[0]?.message?.content;
  return typeof content === "string" ? content.trim() : "";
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
  if (!apiKey || (!freeProvider && (provider !== "yandex" || !folderId)) ||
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
  if (!remaining || active >= 2) return send(response, 429, { error: "Слишком много запросов. Попробуй чуть позже." });
  remaining--;
  active++;
  try {
    const data = await parseRequest(request);
    if (!data) return send(response, 400, { error: "Проверь вопрос и длину сообщения." });
    const input = JSON.stringify({
      question: data.question, lesson: data.lesson, selectedAnswer: data.choice,
      ...(data.previousTurns.length > 0 && { previousTurns: data.previousTurns }),
    });
    const result = await fetch(freeProvider?.url ?? "https://ai.api.cloud.yandex.net/v1/responses", {
      method: "POST",
      headers: {
        Authorization: freeProvider ? `Bearer ${apiKey}` : `Api-Key ${apiKey}`,
        "Content-Type": "application/json",
        ...(!freeProvider && folderId ? { "x-folder-id": folderId } : {}),
      },
      redirect: "error",
      signal: AbortSignal.timeout(25_000),
      body: JSON.stringify(freeProvider ? {
        model: freeProvider.model,
        max_tokens: 800,
        messages: [{ role: "system", content: instructions }, { role: "user", content: input }],
      } : {
        model: `gpt://${folderId}/${model}`, store: false, max_output_tokens: 800,
        reasoning: { effort: "none" }, instructions, input,
      }),
    });
    if (freeProvider && result.status === 429) return send(response, 429, { error: "Лимит бесплатной модели исчерпан. Попробуй позже." });
    if (!result.ok) return send(response, 502, { error: "Модель недоступна. Попробуй позже." });
    const body: unknown = await result.json();
    const answer = freeProvider ? extractChatText(body) : extractText(body);
    if (!answer) return send(response, 502, { error: "Модель не вернула текст ответа." });
    return send(response, 200, { answer });
  } catch {
    return send(response, 502, { error: "Не удалось получить ответ от модели." });
  } finally {
    active--;
  }
});

server.listen(port, "127.0.0.1", () => console.log(`Buildly assistant listening on port ${port}`));
