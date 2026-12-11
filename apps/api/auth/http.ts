import type { IncomingMessage, ServerResponse } from "node:http";
import { getLessonPrerequisites, isLessonUnlocked } from "../../client/src/learning/lessons.ts";
import { createCode, normalizeEmail } from "./credentials.ts";
import { gradeAttempt } from "./progress.ts";
import type { ProgressStore } from "./progress.ts";
import type { AuthStore } from "./store.ts";
import { yandexCallback, yandexTransactionAge } from "./yandex.ts";
import type { YandexOAuth } from "./yandex.ts";

type AuthOptions = {
  origin: string;
  store: Pick<AuthStore, "issue" | "invalidate" | "verify" | "userFor" | "revoke">;
  sendCode?: (email: string, code: string) => Promise<void>;
  progress?: Pick<ProgressStore, "read" | "complete">;
  yandex?: { oauth: YandexOAuth; store: Pick<AuthStore, "hasYandex" | "linkYandex" | "signInWithYandex"> };
};

function send(response: ServerResponse, status: number, body: object) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(body));
}

async function bodyOf(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    const bytes = Buffer.from(chunk);
    length += bytes.length;
    if (length > 4096) {
      request.resume();
      return null;
    }
    chunks.push(bytes);
  }
  try {
    const body: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

export function createAuthHandler({ origin, store, sendCode, yandex, progress }: AuthOptions) {
  const secure = origin.startsWith("https://");
  const cookie = secure ? "__Host-buildly_session" : "buildly_session";
  const transactionCookie = secure ? "__Host-buildly_yandex" : "buildly_yandex";
  function setCookie(response: ServerResponse, token: string, maxAge: number, name = cookie) {
    response.appendHeader("Set-Cookie", `${name}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`);
  }
  function redirectYandex(response: ServerResponse, status: string) {
    response.writeHead(303, {
      Location: `/sign-in?yandex=${status}`, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
    }).end();
  }
  return async (request: IncomingMessage, response: ServerResponse) => {
    const path = request.url;
    const readCookie = (name: string) => request.headers.cookie?.split(/;\s*/u)
      .find(value => value.startsWith(`${name}=`))?.slice(name.length + 1);
    const token = readCookie(cookie);
    const session = token && /^[\w-]{43}$/u.test(token) ? token : undefined;
    try {
      if (path === "/api/auth/progress") {
        const method = request.method;
        if (method !== "GET" && method !== "POST") return send(response, 405, { error: "Допустимы GET и POST." });
        if (method === "POST" && request.headers.origin !== origin) {
          return send(response, 403, { error: "Источник запроса запрещён." });
        }
        const user = session ? await store.userFor(session) : null;
        if (!user) return send(response, 401, { error: "Войди, чтобы сохранить прогресс." });
        if (!progress) return send(response, 503, { error: "Хранилище прогресса пока недоступно." });
        if (method === "GET") return send(response, 200, { userId: user.id, progress: await progress.read(user.id) });
        if (request.headers["content-type"]?.split(";")[0] !== "application/json") {
          return send(response, 415, { error: "Ожидается JSON." });
        }
        const body = await bodyOf(request);
        const attempt = body && gradeAttempt(body);
        if (!body || !attempt) return send(response, 400, { error: "Проверь данные задания." });
        if (!("userId" in body) || body.userId !== user.id) {
          return send(response, 409, { error: "Аккаунт изменился. Обнови страницу." });
        }
        if (!attempt.correct) return send(response, 200, { correct: false });
        if (getLessonPrerequisites(attempt.lessonId).length &&
            !isLessonUnlocked(attempt.lessonId, (await progress.read(user.id)).completed)) {
          return send(response, 409, { error: "Сначала пройди предыдущие уроки модуля." });
        }
        return send(response, 200, { correct: true, progress: await progress.complete(user.id, attempt.lessonId) });
      }

      if (path?.split("?")[0] === yandexCallback) {
        if (request.method !== "GET") return send(response, 405, { error: "Допустим метод GET." });
        if (!yandex) return send(response, 404, { error: "Яндекс ID не настроен." });
        setCookie(response, "", 0, transactionCookie);
        try {
          const query = new URLSearchParams(path.slice(yandexCallback.length + 1));
          const subject = await yandex.oauth.identify(query, readCookie(transactionCookie) ?? "", session);
          if (!subject) return redirectYandex(response, "failed");
          if (session) {
            return redirectYandex(response, await yandex.store.linkYandex(subject, session) ? "linked" : "conflict");
          }
          const newToken = await yandex.store.signInWithYandex(subject);
          if (!newToken) return redirectYandex(response, "unlinked");
          setCookie(response, newToken, 7 * 86400);
          return redirectYandex(response, "signed-in");
        } catch {
          return redirectYandex(response, "failed");
        }
      }

      if (path === "/api/auth/yandex/start") {
        if (request.method !== "POST") return send(response, 405, { error: "Допустим метод POST." });
        if (request.headers.origin !== origin) return send(response, 403, { error: "Источник запроса запрещён." });
        if (!yandex) return send(response, 404, { error: "Яндекс ID не настроен." });
        if (session && !await store.userFor(session)) {
          setCookie(response, "", 0);
          return send(response, 401, { error: "Сессия истекла. Попробуй снова." });
        }
        if (request.headers["content-type"]?.split(";")[0] !== "application/json") {
          return send(response, 415, { error: "Ожидается JSON." });
        }
        const body = await bodyOf(request);
        const mode = body && "mode" in body ? body.mode : undefined;
        if ((mode !== "link" && mode !== "sign-in") || (mode === "link") !== Boolean(session)) {
          return send(response, 409, { error: "Состояние аккаунта изменилось. Обнови страницу." });
        }
        const { authorizeUrl, transaction } = yandex.oauth.begin(session);
        setCookie(response, transaction, yandexTransactionAge, transactionCookie);
        return send(response, 200, { authorizeUrl });
      }

      if (path === "/api/auth/me" && request.method === "GET") {
        const user = session ? await store.userFor(session) : null;
        const capabilities = yandex ? { yandexEnabled: true, yandexLinked: user ? await yandex.store.hasYandex(user.id) : false } : {};
        return send(response, 200, { user, ...capabilities, ...(!sendCode && { emailEnabled: false }) });
      }

      if (path !== "/api/auth/request-code" && path !== "/api/auth/verify-code" && path !== "/api/auth/logout") {
        return send(response, 404, { error: "Маршрут не найден." });
      }
      if (request.method !== "POST") return send(response, 405, { error: "Допустим метод POST." });
      if (request.headers.origin !== origin) return send(response, 403, { error: "Источник запроса запрещён." });

      if (path === "/api/auth/logout") {
        if (session) await store.revoke(session);
        setCookie(response, "", 0);
        return send(response, 200, { user: null });
      }
      if (request.headers["content-type"]?.split(";")[0] !== "application/json") {
        return send(response, 415, { error: "Ожидается JSON." });
      }
      const body = await bodyOf(request);
      if (!body) return send(response, 400, { error: "Некорректный запрос." });

      if (path === "/api/auth/request-code") {
        if (!sendCode) return send(response, 503, { error: "Отправка кодов по почте ещё не настроена." });
        const email = normalizeEmail("email" in body ? body.email : undefined);
        if (!email) return send(response, 400, { error: "Проверь адрес почты." });
        const code = createCode();
        const id = await store.issue(email, code);
        if (!id) return send(response, 429, { error: "Подожди перед повторной отправкой кода." });
        try {
          await sendCode(email, code);
        } catch {
          await store.invalidate(id);
          return send(response, 503, { error: "Письмо не отправилось. Попробуй позже." });
        }
        return send(response, 202, { challengeId: id });
      }

      const id = "challengeId" in body ? body.challengeId : undefined;
      const code = "code" in body ? body.code : undefined;
      if (typeof id !== "string" || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/iu.test(id) ||
          typeof code !== "string" || !/^\d{6}$/u.test(code)) {
        return send(response, 400, { error: "Введи шестизначный код." });
      }
      const result = await store.verify(id, code);
      if (!result) return send(response, 401, { error: "Код неверный или устарел." });
      setCookie(response, result.token, 7 * 86400);
      return send(response, 200, { user: result.user, newAccount: result.newAccount });
    } catch {
      return send(response, 503, { error: path === "/api/auth/progress"
        ? "Прогресс временно недоступен. Попробуй ещё раз." : "Вход временно недоступен." });
    }
  };
}
