import assert from "node:assert/strict";
import test from "node:test";

import { gradeAttempt } from "../../api/auth/progress.ts";
import { readLearningProgress } from "../src/learning/activity.ts";
import { getCourseSections } from "../src/learning/course-path.ts";
import { allLessons, availableCourses, countCourseLessons, findNextLesson, getLessonTrack, isLessonUnlocked,
  readCourseSelection, resolveCourseSelection } from "../src/learning/lessons.ts";

const solutions = {
  "javascript-filter": "const passed = scores.filter(score => score >= 10);",
  "javascript-map": "const doubled = scores.map(score => score * 2);",
  "javascript-reduce": "const sum = scores.reduce((total, score) => total + score, 0);",
  "javascript-closures": "function multiplier(factor) { return value => value * factor; }",
  "python-dicts": 'result = scores.get("guest", 0)',
  "python-generators": "total = sum(score for score in scores if score >= 5)",
  "typescript-object-types": "type Profile = { name: string; score?: number };",
  "typescript-generics": "function identity<T>(value: T): T { return value; }",
  "java-list-size": "int count = points.size();",
  "java-stream-filter": "long passed = scores.stream().filter(score -> score >= 5).count();",
  "csharp-null-fallback": 'string label = alias ?? "Гость";',
  "csharp-linq-count": "int passed = scores.Count(score => score >= 5);",
  "go-map-lookup": 'score, ok := scores["ada"]',
  "go-error-returns": "if err != nil {\n    return 0, err\n}",
} as const;

test("legacy selections default to beginner and the new stored level is restored", () => {
  assert.deepEqual(readCourseSelection("python"), { courseId: "python", level: "beginner" });
  assert.deepEqual(readCourseSelection('{"courseId":"go","level":"advanced"}'), { courseId: "go", level: "advanced" });
  assert.deepEqual(readCourseSelection('{"courseId":"java","level":"unknown"}'), { courseId: "java", level: "beginner" });
  assert.deepEqual(readCourseSelection("{broken"), { courseId: "javascript", level: "beginner" });
  assert.deepEqual(resolveCourseSelection("javascript", undefined, { courseId: "go", level: "advanced" }),
    { courseId: "javascript", level: "beginner" });
});

test("each language has independent intermediate and advanced paths that preserve earlier progress", () => {
  const covered: string[] = [];
  for (const { id } of availableCourses) {
    for (const level of ["intermediate", "advanced"] as const) {
      const nodes = getCourseSections(id, level).flatMap(section => section.topics.flatMap(topic => topic.nodes));
      const lessons = nodes.filter(node => node.kind === "practice").map(node => node.lesson);
      assert.equal(lessons.length, id === "javascript" ? 2 : 1);
      const [first, second] = lessons;
      assert.deepEqual(getLessonTrack(first.id), { courseId: id, level });
      assert.equal(findNextLesson(["variables"], id, level)?.id, first.id);
      assert.equal(isLessonUnlocked(first.id, []), true);
      const completed = readLearningProgress(JSON.stringify(["variables", first.id])).completed;
      assert.equal(countCourseLessons(completed, id, level), 1);
      assert.equal(countCourseLessons(completed, "javascript"), 1);
      assert.equal(findNextLesson(completed, id, level)?.id, second?.id);
      if (second) {
        assert.equal(isLessonUnlocked(second.id, []), false);
        assert.equal(isLessonUnlocked(second.id, completed), true);
      }
      covered.push(...lessons.map(lesson => lesson.id));
    }
  }
  assert.deepEqual(covered.sort(), Object.keys(solutions).sort());
  assert.equal(allLessons.length, 58);
});

test("server grading accepts the complete solution for every higher-level lesson", () => {
  for (const [lessonId, source] of Object.entries(solutions)) {
    const lesson = allLessons.find(item => item.id === lessonId)!;
    assert.equal(gradeAttempt({ lessonId, answer: lesson.correct, source })?.correct, true, lessonId);
    assert.equal(gradeAttempt({ lessonId, answer: (lesson.correct + 1) % lesson.options.length, source })?.correct, false, lessonId);
    assert.equal(gradeAttempt({ lessonId, answer: lesson.correct, source: source + "\nextra()" })?.correct, false, lessonId);
  }
});
