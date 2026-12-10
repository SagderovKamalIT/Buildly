import nodemailer from "nodemailer";

import { requireEnv } from "./env.ts";

export function createAuthMailer() {
  const port = Number(process.env.BUILDLY_SMTP_PORT ?? 587);
  if (port !== 465 && port !== 587) throw new Error("BUILDLY_SMTP_PORT must be 465 or 587");

  const from = requireEnv("BUILDLY_SMTP_FROM");
  const transport = nodemailer.createTransport({
    host: requireEnv("BUILDLY_SMTP_HOST"),
    port,
    secure: port === 465,
    requireTLS: true,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
    auth: { user: requireEnv("BUILDLY_SMTP_USER"), pass: requireEnv("BUILDLY_SMTP_PASSWORD") },
  });
  return { from, transport };
}
