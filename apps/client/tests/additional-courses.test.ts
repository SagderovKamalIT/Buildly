import assert from "node:assert/strict";
import test from "node:test";

import { gradeAttempt } from "../../api/auth/progress.ts";
import { readLearningProgress } from "../src/learning/activity.ts";
import { checkCodeExercise } from "../src/learning/code-exercises.ts";
import { getCourseSections } from "../src/learning/course-path.ts";
import { allLessons, countCourseLessons, courseCatalog, findNextLesson, getLessonCourse, isLessonUnlocked } from "../src/learning/lessons.ts";

const samples = {
  "python-variables": "score = 8",
  "python-conditions": 'if score >= 10:\n    print("Готово")',
  "python-lists": "print(tools[1])",
  "typescript-types": "const score: number = 7;",
  "typescript-functions": "function double(value: number): number { return value * 2; }",
  "typescript-unions": 'let mode: "light" | "dark" = "light";',
} as const;

test("additional courses have independent paths, prerequisites and progress", () => {
  assert.equal(new Set(allLessons.map(lesson => lesson.id)).size, 35);
  for (const id of ["python", "typescript"] as const) {
    const lessons = courseCatalog[id].lessons;
    const nodes = getCourseSections(id).flatMap(section => section.topics.flatMap(topic => topic.nodes));
    assert.deepEqual(nodes.map(node => node.kind === "practice" && node.lesson.id), lessons.map(lesson => lesson.id));
    const [first, second] = lessons;
    const completed = readLearningProgress(JSON.stringify(["variables", first.id])).completed;
    assert.equal(getLessonCourse(first.id).id, id);
    assert.equal(isLessonUnlocked(second.id, ["variables"]), false);
    assert.equal(isLessonUnlocked(second.id, completed), true);
    assert.equal(countCourseLessons(completed, id), 1);
    assert.equal(findNextLesson(completed, id)?.id, second.id);
    assert.equal(findNextLesson(lessons.map(lesson => lesson.id), id), undefined);
  }
});

test("the server verifies each new course's quiz and code", () => {
  for (const [lessonId, source] of Object.entries(samples)) {
    const lesson = allLessons.find(item => item.id === lessonId)!;
    assert.equal(gradeAttempt({ lessonId, answer: lesson.correct, source })?.correct, true, lessonId);
    assert.equal(gradeAttempt({ lessonId, answer: (lesson.correct + 1) % lesson.options.length, source })?.correct, false, lessonId);
    assert.equal(gradeAttempt({ lessonId, answer: lesson.correct, source: source + "\nprint(0)" })?.correct, false, lessonId);
  }
  assert.equal(checkCodeExercise("python-conditions", 'if score >= 10:\nprint("Готово")'), false);
  assert.equal(checkCodeExercise("python-variables", " score = 8"), false);
  assert.equal(checkCodeExercise("typescript-unions", "let mode: 'dark' | 'light' = 'light';"), true);
});
