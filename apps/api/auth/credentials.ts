import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

export function normalizeEmail(value: unknown) {
  if (typeof value !== "string") return;
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[a-z\d-]+(?:\.[a-z\d-]+)+$/u.test(email)) return;
  return email;
}

export function codeDigest(secret: string, id: string, code: string) {
  return createHmac("sha256", secret).update(id).update(":").update(code).digest();
}

export function matchesCode(expected: Buffer, candidate: Buffer) {
  return expected.length === candidate.length && timingSafeEqual(expected, candidate);
}

export function createCode() {
  return String(randomInt(1_000_000)).padStart(6, "0");
}

export function newSession() {
  return randomBytes(32).toString("base64url");
}

export function sessionDigest(token: string) {
  return createHash("sha256").update(token).digest();
}
