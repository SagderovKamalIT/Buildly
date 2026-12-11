import type { LearningProgress } from "./activity";
import type { LessonPractice } from "./code-exercises";

type Attempt = { lessonId: string } & LessonPractice;
type Snapshot = { userId: string; progress: LearningProgress };
type Result = { correct: false } | { correct: true; progress: LearningProgress };

function request(body?: Attempt & { userId: string }) {
  return fetch("/api/auth/progress", {
    method: body ? "POST" : "GET",
    credentials: "same-origin",
    headers: body && { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(12_000),
  });
}

export async function readAccountProgress(): Promise<Snapshot | null> {
  const response = await request();
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("Не удалось загрузить прогресс аккаунта.");
  return response.json();
}

export async function submitAccountAttempt(userId: string, attempt: Attempt): Promise<Result> {
  const response = await request({ userId, ...attempt });
  if (!response.ok) throw new Error("Не удалось сохранить прогресс аккаунта.");
  return response.json();
}
