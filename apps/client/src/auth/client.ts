import { Platform } from "react-native";

export const emailSignInAvailable =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_BUILDLY_STATIC_DEMO !== "1";

export type Account = { id: string; email: string };

export async function authRequest<Result>(
  action: "me" | "request-code" | "verify-code" | "logout" | "yandex/start",
  body?: { email: string } | { challengeId: string; code: string } | { mode: "link" | "sign-in" },
): Promise<Result> {
  const unavailable = "Вход временно недоступен. Попробуй позже.";
  const response = await fetch(`/api/auth/${action}`, {
    method: action === "me" ? "GET" : "POST",
    credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => { throw new Error(unavailable); });
  if (!response.headers.get("content-type")?.startsWith("application/json")) {
    throw new Error(unavailable);
  }
  const result = await response.json().catch(() => { throw new Error(unavailable); });
  if (!response.ok) {
    throw new Error(typeof result?.error === "string" ? result.error : unavailable);
  }
  return result as Result;
}
