import { createServer } from "node:http";
import { requireEnv } from "./auth/env.ts";
import { createAuthMailer } from "./auth/mail.ts";
import pg from "pg";

import { createAuthHandler } from "./auth/http.ts";
import { ProgressStore } from "./auth/progress.ts";
import { AuthStore } from "./auth/store.ts";
import { createYandexOAuth } from "./auth/yandex.ts";

const origin = new URL(requireEnv("BUILDLY_AUTH_ORIGIN"));
const localHttp = origin.protocol === "http:" && process.env.BUILDLY_AUTH_ALLOW_HTTP_LOCAL === "1" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
if (origin.protocol !== "https:" && !localHttp) {
  throw new Error("BUILDLY_AUTH_ORIGIN must use HTTPS except in explicit loopback development");
}

const secret = requireEnv("BUILDLY_AUTH_OTP_SECRET");
if (!/^[\da-f]{64}$/iu.test(secret)) throw new Error("BUILDLY_AUTH_OTP_SECRET must be 32 random bytes in hex");
const skipSmtp = process.env.BUILDLY_SMTP_DISABLED_LOCAL === "1";
if (skipSmtp && !localHttp) throw new Error("BUILDLY_SMTP_DISABLED_LOCAL requires local HTTP authentication");
const mail = skipSmtp ? undefined : createAuthMailer();

const pool = new pg.Pool({ connectionString: requireEnv("DATABASE_URL"), max: 5, connectionTimeoutMillis: 5000 });
pool.on("error", () => console.error("Buildly auth database connection lost"));
await pool.query("SELECT 1 FROM auth_users LIMIT 1");

const store = new AuthStore(pool, secret);
const progressUrl = process.env.BUILDLY_PROGRESS_DATABASE_URL?.trim();
const progressPool = progressUrl
  ? new pg.Pool({ connectionString: progressUrl, max: 3, connectionTimeoutMillis: 5000 })
  : undefined;
progressPool?.on("error", () => console.error("Buildly progress database connection lost"));
const clientId = process.env.BUILDLY_YANDEX_CLIENT_ID?.trim();
const clientSecret = process.env.BUILDLY_YANDEX_CLIENT_SECRET?.trim();
if (Boolean(clientId) !== Boolean(clientSecret)) throw new Error("Configure both Buildly Yandex ID credentials");
const yandex = clientId && clientSecret
  ? { oauth: createYandexOAuth({ origin: origin.origin, secret, clientId, clientSecret }), store }
  : undefined;
if (yandex) await pool.query("SELECT 1 FROM auth_yandex_identities LIMIT 1");

const handler = createAuthHandler({
  origin: origin.origin,
  store,
  yandex,
  progress: progressPool && new ProgressStore(progressPool),
  sendCode: mail && (async (email, code) => {
    await mail.transport.sendMail({
      from: mail.from,
      to: email,
      subject: "Код входа в Buildly",
      text: `Твой код входа в Buildly: ${code}. Он действует 10 минут.`,
    });
  }),
});

const port = Number(process.env.BUILDLY_AUTH_PORT ?? 8788);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("BUILDLY_AUTH_PORT is invalid");
createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, handler).listen(port, "127.0.0.1", () => {
  console.log(`Buildly authentication listening on port ${port}`);
});
