import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

type Options = { origin: string; clientId: string; clientSecret: string; secret: string; fetcher?: typeof fetch };
type Transaction = { state: string; verifier: string; binding: string; expires: number };

const random = () => randomBytes(32).toString("base64url");
const digest = (value: string) => createHash("sha256").update(value).digest("base64url");

export const yandexCallback = "/api/auth/yandex/callback";
export const yandexTransactionAge = 600;

export function createYandexOAuth({ origin, clientId, clientSecret, secret, fetcher = fetch }: Options) {
  const redirectUri = origin + yandexCallback;
  const signature = (payload: string) =>
    createHmac("sha256", secret).update("buildly-yandex-oauth:").update(payload).digest();
  const bindingOf = (session?: string) => session ? digest(session) : "";

  return {
    begin(session?: string) {
      const flow: Transaction = {
        state: random(), verifier: random(), binding: bindingOf(session),
        expires: Date.now() + yandexTransactionAge * 1000,
      };
      const payload = Buffer.from(JSON.stringify(flow)).toString("base64url");
      const url = new URL("https://oauth.yandex.ru/authorize");
      url.search = new URLSearchParams({
        response_type: "code", client_id: clientId, redirect_uri: redirectUri, scope: "login:info",
        state: flow.state, code_challenge: digest(flow.verifier), code_challenge_method: "S256",
      }).toString();
      return { authorizeUrl: url.href, transaction: payload + "." + signature(payload).toString("base64url") };
    },
    async identify(query: URLSearchParams, transaction: string, session?: string) {
      if (!/^[\w-]{1,512}\.[\w-]{43}$/u.test(transaction)) return null;
      const [payload, tag] = transaction.split(".");
      const received = Buffer.from(tag, "base64url");
      if (received.length !== 32 || !timingSafeEqual(received, signature(payload))) return null;
      const flow = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Transaction;
      if (flow.expires <= Date.now() || flow.binding !== bindingOf(session) ||
          query.getAll("state").length !== 1 || query.get("state") !== flow.state || query.has("error")) return null;
      const code = query.get("code");
      if (query.getAll("code").length !== 1 || !code || code.length > 1024) return null;

      const tokenResponse = await fetcher("https://oauth.yandex.ru/token", {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(7000),
        headers: { Authorization: "Basic " + Buffer.from(clientId + ":" + clientSecret).toString("base64") },
        body: new URLSearchParams({
          grant_type: "authorization_code", code, code_verifier: flow.verifier, redirect_uri: redirectUri,
        }),
      });
      if (!tokenResponse.ok) return null;
      const token: { access_token?: unknown } = await tokenResponse.json();
      if (typeof token?.access_token !== "string" || !token.access_token) return null;
      const infoResponse = await fetcher("https://login.yandex.ru/info?format=json", {
        headers: { Authorization: `OAuth ${token.access_token}` },
        redirect: "error", signal: AbortSignal.timeout(7000),
      });
      if (!infoResponse.ok) return null;
      const info: { id?: unknown; client_id?: unknown } = await infoResponse.json();
      return info?.client_id === clientId && typeof info.id === "string" && /^\d{1,32}$/u.test(info.id)
        ? info.id : null;
    },
  };
}

export type YandexOAuth = ReturnType<typeof createYandexOAuth>;
