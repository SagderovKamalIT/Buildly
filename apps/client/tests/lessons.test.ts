import assert from "node:assert/strict";
import test from "node:test";

import { completeLesson, lessons, lessonXp, readProgress } from "../src/learning/lessons.ts";

test("five lessons have valid correct answers and explanations", () => {
  assert.equal(lessons.length, 5);
  assert.equal(new Set(lessons.map(lesson => lesson.id)).size, 5);
  for (const lesson of lessons) {
    assert.ok(lesson.options[lesson.correct]);
    assert.ok(lesson.explanation);
  }
});

test("wrong and repeated answers do not award XP", () => {
  const lesson = lessons[0];
  const empty: string[] = [];
  assert.equal(completeLesson(empty, lesson, -1), empty);
  const completed = completeLesson(empty, lesson, lesson.correct);
  assert.equal(completed.length * lessonXp, 20);
  assert.equal(completeLesson(completed, lesson, lesson.correct), completed);
});

test("stored progress ignores unknown and duplicate lessons", () => {
  assert.deepEqual(readProgress('["variables","variables","missing"]'), ["variables"]);
  assert.deepEqual(readProgress("{"), []);
});
