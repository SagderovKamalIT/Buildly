import { Platform } from "react-native";

export const emailSignInAvailable =
  Platform.OS === "web" && process.env.EXPO_PUBLIC_BUILDLY_STATIC_DEMO !== "1";

export type Account = { id: string; email: string };

const sessionListeners = new Set<() => void>();
let sessionChannel: BroadcastChannel | undefined;

function notifySessionChange() {
  sessionListeners.forEach(listener => listener());
}

export function onSessionChange(listener: () => void) {
  if (!sessionChannel && emailSignInAvailable && typeof window !== "undefined" && "BroadcastChannel" in window) {
    sessionChannel = new BroadcastChannel("buildly.session");
    sessionChannel.onmessage = notifySessionChange;
  }
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
    if (!sessionListeners.size) {
      sessionChannel?.close();
      sessionChannel = undefined;
    }
  };
}

export async function authRequest<Result>(
  action: "me" | "request-code" | "verify-code" | "logout" | "yandex/start",
  body?: { email: string } | { challengeId: string; code: string } | { mode: "link" | "sign-in" },
  signal?: AbortSignal,
): Promise<Result> {
  const unavailable = "Вход временно недоступен. Попробуй позже.";
  const response = await fetch(`/api/auth/${action}`, {
    method: action === "me" ? "GET" : "POST",
    credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal,
  }).catch(() => { throw new Error(unavailable); });
  if (!response.headers.get("content-type")?.startsWith("application/json")) {
    throw new Error(unavailable);
  }
  const result = await response.json().catch(() => { throw new Error(unavailable); });
  if (!response.ok) {
    throw new Error(typeof result?.error === "string" ? result.error : unavailable);
  }
  if (action === "verify-code" || action === "logout") {
    notifySessionChange();
    sessionChannel?.postMessage(null);
  }
  return result as Result;
}
