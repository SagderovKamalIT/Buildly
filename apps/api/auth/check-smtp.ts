import { createAuthMailer } from "./mail.ts";

const { transport } = createAuthMailer();
try {
  await transport.verify();
  console.log("SMTP connection, TLS and authentication verified");
} catch (error) {
  const code = error instanceof Error && "code" in error && typeof error.code === "string" &&
    /^[A-Z0-9_]{1,24}$/u.test(error.code) ? error.code : "UNKNOWN";
  const status = error instanceof Error && "responseCode" in error && typeof error.responseCode === "number"
    ? ` (${error.responseCode})` : "";
  console.error(`SMTP verification failed: ${code}${status}`);
  process.exitCode = 1;
} finally {
  transport.close();
}
