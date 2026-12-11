import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";

import { lessons } from "../client/src/learning/lessons.ts";
import { createAuthHandler } from "./auth/http.ts";
import type { LearningProgress } from "../client/src/learning/activity.ts";

test("progress uses the session account and completes a lesson only with a correct quiz and code", async () => {
  const origin = "https://buildly.example";
  const first = "a".repeat(43);
  const second = "b".repeat(43);
  const data = new Map<string, Set<string>>();
  const writes: string[] = [];
  function read(id: string): Promise<LearningProgress> {
    return Promise.resolve({ completed: [...(data.get(id) ?? [])], days: {} });
  }
  const server = createServer(createAuthHandler({
    origin,
    store: {
      issue: async () => null,
      invalidate: async () => {},
      verify: async () => null,
      revoke: async () => {},
      userFor: async token => token === first || token === second ? { id: token, email: "test@example.com" } : null,
    },
    progress: {
      read,
      complete: async (id, lesson) => {
        writes.push(lesson);
        const completed = data.get(id) ?? new Set<string>();
        completed.add(lesson);
        data.set(id, completed);
        return read(id);
      },
    },
  })).listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const url = `http://127.0.0.1:${address.port}/api/auth/progress`;
    const cookie = (token: string) => ({ Cookie: `__Host-buildly_session=${token}` });
    const [lesson] = lessons;
    const post = (body: object, token = first, source = origin) => fetch(url, {
      method: "POST",
      headers: { ...cookie(token), Origin: source, "Content-Type": "application/json" },
      body: JSON.stringify({ userId: first, lessonId: lesson.id, ...body }),
    });
    const source = 'let name = "Buildly";';
    const attempt = { answer: lesson.correct, source };
    assert.equal((await fetch(url)).status, 401);
    assert.equal((await fetch(url, { headers: cookie("c".repeat(43)) })).status, 401);
    assert.equal((await post(attempt, first, "https://other.example")).status, 403);
    assert.equal((await post(attempt, second)).status, 409);
    assert.equal((await post({ ...attempt, lessonId: "unknown" })).status, 400);
    assert.equal((await post({ answer: lesson.correct })).status, 400);
    assert.equal((await post({ source })).status, 400);
    assert.equal((await post({ ...attempt, source: " " })).status, 400);
    assert.equal((await post({ ...attempt, answer: -1 })).status, 400);
    const wrongQuiz = await post({ ...attempt, answer: (lesson.correct + 1) % lesson.options.length });
    const wrongCode = await post({ ...attempt, source: "let x = 1;" });
    assert.equal(wrongQuiz.status, 200);
    assert.equal(wrongCode.status, 200);
    assert.deepEqual(await wrongQuiz.json(), { correct: false });
    assert.deepEqual(await wrongCode.json(), { correct: false });
    assert.deepEqual(await read(first), { completed: [], days: {} });
    const assignment = lessons[1];
    const assignmentAttempt = { lessonId: assignment.id, answer: assignment.correct, source: "points = points + 3;" };
    assert.equal((await post(assignmentAttempt)).status, 409);
    assert.deepEqual(writes, []);
    const correct = { correct: true, progress: { completed: [lesson.id], days: {} } };
    assert.deepEqual(await (await post(attempt)).json(), correct);
    assert.deepEqual(await (await post(attempt)).json(), correct);
    assert.deepEqual(await (await fetch(url, { headers: cookie(first) })).json(), { userId: first, progress: correct.progress });
    assert.deepEqual(await (await fetch(url, { headers: cookie(second) })).json(), { userId: second, progress: await read(second) });
    const unlocked = await post(assignmentAttempt);
    assert.equal(unlocked.status, 200);
    assert.deepEqual((await unlocked.json()).progress.completed, [lesson.id, assignment.id]);
    const arrayLessons = ["arrays", "arrays-length", "arrays-push"].map(id => lessons.find(lesson => lesson.id === id)!);
    const arraySources = ["console.log(skills[1]);", "console.log(names[names.length - 1]);", 'topics.push("JS");'];
    const postArray = (index: number) => post({
      lessonId: arrayLessons[index].id, answer: arrayLessons[index].correct, source: arraySources[index],
    });
    assert.equal((await postArray(1)).status, 409);
    assert.equal((await postArray(0)).status, 200);
    assert.equal((await postArray(2)).status, 409);
    assert.equal((await postArray(1)).status, 200);
    assert.equal((await postArray(2)).status, 200);
  } finally {
    server.close();
    await once(server, "close");
  }
});
