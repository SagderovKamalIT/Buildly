import { completeLesson, readProgress } from "./lessons.ts";
import type { Lesson } from "./lessons.ts";

export type LearningProgress = {
  completed: readonly string[];
  days: Readonly<Record<string, string>>;
};

export function dayKey(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(value => String(value).padStart(2, "0")).join("-");
}

export function readLearningProgress(value: string | null): LearningProgress {
  try {
    const data = JSON.parse(value ?? "null");
    if (data && !Array.isArray(data) && typeof data === "object") {
      const completed = readProgress(JSON.stringify(data.completed));
      const days = Object.fromEntries(completed.flatMap(id => {
        const day: unknown = data.days?.[id];
        return typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) ? [[id, day]] : [];
      }));
      return { completed, days };
    }
  } catch {
    return { completed: [], days: {} };
  }
  return { completed: readProgress(value), days: {} };
}

export function recordCompletion(previous: LearningProgress, lesson: Lesson, answer: number, now = new Date()) {
  const completed = completeLesson(previous.completed, lesson, answer);
  if (completed === previous.completed) return previous;
  return { completed, days: { ...previous.days, [lesson.id]: dayKey(now) } };
}

export function summarizeActivity(days: Readonly<Record<string, string>>, now = new Date()) {
  const active = new Set(Object.values(days));
  const today = dayKey(now);
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  if (!active.has(today)) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (active.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7), 12);
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    const day = dayKey(date);
    return { day, complete: active.has(day) };
  });
  const weekTotal = Object.values(days).filter(day => day >= week[0].day && day <= today).length;
  return { streak, week, weekTotal, hasActivity: active.size > 0 };
}
