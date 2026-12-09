import assert from "node:assert/strict";
import test from "node:test";

import { completeLesson, findNextLesson, lessons, lessonXp, readProgress } from "../src/learning/lessons.ts";

test("all nine lessons have valid correct answers and explanations", () => {
  assert.equal(lessons.length, 9);
  assert.equal(new Set(lessons.map(lesson => lesson.id)).size, 9);
  for (const lesson of lessons) {
    assert.ok(lesson.options[lesson.correct]);
    assert.ok(lesson.explanation);
  }
});

test("resume chooses the first unfinished lesson, including out-of-order progress", () => {
  assert.equal(findNextLesson([])?.id, "variables");
  assert.equal(findNextLesson(["operators", "variables"])?.id, "types");
  assert.equal(findNextLesson(lessons.map(lesson => lesson.id)), undefined);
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
  assert.deepEqual(readProgress('["types","arrays","functions"]'), ["types", "arrays", "functions"]);
  const strings = lessons.find(lesson => lesson.id === "strings");
  assert.ok(strings);
  assert.deepEqual(completeLesson(["types"], strings, strings.correct), ["types", "strings"]);
});
