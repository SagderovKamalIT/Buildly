import type { Pool } from "pg";

import type { LearningProgress } from "../../client/src/learning/activity.ts";
import { checkCodeExercise, maxCodeLength } from "../../client/src/learning/code-exercises.ts";
import { lessons } from "../../client/src/learning/lessons.ts";

export function gradeAttempt(body: object) {
  const lesson = "lessonId" in body ? lessons.find(item => item.id === body.lessonId) : undefined;
  if (!lesson || ("answer" in body) === ("source" in body)) return null;
  if ("answer" in body) {
    const answer = body.answer;
    if (typeof answer !== "number" || !Number.isInteger(answer) || answer < 0 || answer >= lesson.options.length) {
      return null;
    }
    return { lessonId: lesson.id, correct: answer === lesson.correct };
  }
  if (!("source" in body) || typeof body.source !== "string" ||
      !body.source.trim() || body.source.length > maxCodeLength) return null;
  return { lessonId: lesson.id, correct: checkCodeExercise(lesson.id, body.source) };
}

export class ProgressStore {
  private readonly pool: Pick<Pool, "query">;

  constructor(pool: Pick<Pool, "query">) {
    this.pool = pool;
  }

  async read(userId: string): Promise<LearningProgress> {
    const { rows } = await this.pool.query<{ lesson_id: string; day: string }>(
      `SELECT lesson_id, to_char(completed_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day
       FROM lesson_completions WHERE user_id = $1 ORDER BY completed_at, lesson_id`,
      [userId],
    );
    return {
      completed: rows.map(row => row.lesson_id),
      days: Object.fromEntries(rows.map(row => [row.lesson_id, row.day])),
    };
  }

  async complete(userId: string, lessonId: string) {
    await this.pool.query(
      `INSERT INTO lesson_completions (user_id, lesson_id) VALUES ($1, $2)
       ON CONFLICT (user_id, lesson_id) DO NOTHING`,
      [userId, lessonId],
    );
    return this.read(userId);
  }
}
