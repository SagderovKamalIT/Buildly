import type { IncomingMessage, ServerResponse } from "node:http";
import { createCode, normalizeEmail } from "./credentials.ts";
import type { AuthStore } from "./store.ts";

type AuthOptions = {
  origin: string;
  store: Pick<AuthStore, "issue" | "invalidate" | "verify" | "userFor" | "revoke">;
  sendCode: (email: string, code: string) => Promise<void>;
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

export function createAuthHandler({ origin, store, sendCode }: AuthOptions) {
  const secure = origin.startsWith("https://");
  const cookie = secure ? "__Host-buildly_session" : "buildly_session";
  function setCookie(response: ServerResponse, token: string, maxAge: number) {
    response.setHeader("Set-Cookie", `${cookie}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`);
  }
  return async (request: IncomingMessage, response: ServerResponse) => {
    const path = request.url;
    const token = request.headers.cookie?.split(/;\s*/u).find(value => value.startsWith(`${cookie}=`))?.slice(cookie.length + 1);
    const session = token && /^[\w-]{43}$/u.test(token) ? token : undefined;
    try {
      if (path === "/api/auth/me" && request.method === "GET") {
        const user = session ? await store.userFor(session) : null;
        return send(response, 200, { user });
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
      return send(response, 200, { user: result.user });
    } catch {
      return send(response, 503, { error: "Вход временно недоступен." });
    }
  };
}
