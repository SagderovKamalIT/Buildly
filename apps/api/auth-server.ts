import { createServer } from "node:http";
import nodemailer from "nodemailer";
import pg from "pg";

import { createAuthHandler } from "./auth/http.ts";
import { AuthStore } from "./auth/store.ts";
import { createYandexOAuth } from "./auth/yandex.ts";

function requireEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

const origin = new URL(requireEnv("BUILDLY_AUTH_ORIGIN"));
if (origin.protocol !== "https:" &&
    !(origin.protocol === "http:" && process.env.BUILDLY_AUTH_ALLOW_HTTP_LOCAL === "1" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname))) {
  throw new Error("BUILDLY_AUTH_ORIGIN must use HTTPS except in explicit loopback development");
}

const secret = requireEnv("BUILDLY_AUTH_OTP_SECRET");
if (!/^[\da-f]{64}$/iu.test(secret)) throw new Error("BUILDLY_AUTH_OTP_SECRET must be 32 random bytes in hex");
const smtpPort = Number(process.env.BUILDLY_SMTP_PORT ?? 587);
if (![465, 587].includes(smtpPort)) throw new Error("BUILDLY_SMTP_PORT must be 465 or 587");

const pool = new pg.Pool({ connectionString: requireEnv("DATABASE_URL"), max: 5, connectionTimeoutMillis: 5000 });
pool.on("error", () => console.error("Buildly auth database connection lost"));
await pool.query("SELECT 1 FROM auth_users LIMIT 1");

const from = requireEnv("BUILDLY_SMTP_FROM");
const mail = nodemailer.createTransport({
  host: requireEnv("BUILDLY_SMTP_HOST"),
  port: smtpPort,
  secure: smtpPort === 465,
  requireTLS: true,
  connectionTimeout: 5000,
  greetingTimeout: 5000,
  socketTimeout: 10000,
  auth: { user: requireEnv("BUILDLY_SMTP_USER"), pass: requireEnv("BUILDLY_SMTP_PASSWORD") },
});

const store = new AuthStore(pool, secret);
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
  async sendCode(email, code) {
    await mail.sendMail({
      from,
      to: email,
      subject: "Код входа в Buildly",
      text: `Твой код входа в Buildly: ${code}. Он действует 10 минут.`,
    });
  },
});

const port = Number(process.env.BUILDLY_AUTH_PORT ?? 8788);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("BUILDLY_AUTH_PORT is invalid");
createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, handler).listen(port, "127.0.0.1", () => {
  console.log(`Buildly authentication listening on port ${port}`);
});
