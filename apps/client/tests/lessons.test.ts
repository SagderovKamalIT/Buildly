import assert from "node:assert/strict";
import test from "node:test";

import { completeLesson, findNextLesson, isLessonUnlocked, lessonModules, lessons, lessonXp, readProgress, variableLessons } from "../src/learning/lessons.ts";

test("all 29 lessons have unique IDs, valid answers and separate worked examples", () => {
  assert.equal(lessons.length, 29);
  assert.equal(new Set(lessons.map(lesson => lesson.id)).size, lessons.length);
  for (const lesson of lessons) {
    assert.ok(lesson.options[lesson.correct]);
    assert.ok(lesson.explanation);
    assert.ok(lesson.walkthrough?.length);
    assert.ok(lesson.exampleCode);
    assert.notEqual(lesson.exampleCode, lesson.code);
  }
});

test("all expanded topics open in order and preserve existing introductory lesson IDs", () => {
  const legacyIds = ["variables", "types", "operators", "strings", "logical-operators", "conditions", "ternary-operator", "arrays", "functions"];
  const legacyProgress = readProgress(JSON.stringify(legacyIds));
  assert.deepEqual(legacyProgress, legacyIds);
  assert.deepEqual(lessonModules.map(module => module.id), legacyIds);
  for (const module of lessonModules.slice(1)) {
    const [first, second, third] = module.steps;
    assert.equal(module.steps.length, 3);
    assert.ok(isLessonUnlocked(first.id, []));
    assert.ok(isLessonUnlocked(second.id, legacyProgress));
    assert.equal(isLessonUnlocked(third.id, legacyProgress), false);
    assert.ok(isLessonUnlocked(third.id, [...legacyProgress, second.id]));
  }
});

test("resume chooses the first unfinished lesson, including out-of-order progress", () => {
  assert.equal(findNextLesson([])?.id, "variables");
  assert.equal(findNextLesson(["operators", "variables"])?.id, "variables-assignment");
  assert.equal(findNextLesson(variableLessons.map(lesson => lesson.id))?.id, "types");
  assert.equal(findNextLesson(lessons.map(lesson => lesson.id)), undefined);
});

test("the variables path unlocks in order and preserves old completions", () => {
  const ids = variableLessons.map(lesson => lesson.id);
  const legacy = readProgress('["variables","types"]');
  assert.deepEqual(legacy, ["variables", "types"]);
  assert.equal(ids.length, 5);
  for (const [index, id] of ids.entries()) {
    assert.ok(variableLessons[index].walkthrough?.length);
    assert.ok(variableLessons[index].exampleCode);
    assert.notEqual(variableLessons[index].exampleCode, variableLessons[index].code);
    assert.ok(isLessonUnlocked(id, ids.slice(0, index)));
    if (index > 0) assert.equal(isLessonUnlocked(id, ids.slice(0, index - 1)), false);
  }
  assert.ok(isLessonUnlocked("variables-assignment", legacy));
  assert.ok(isLessonUnlocked("types", []));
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
