import assert from "node:assert/strict";
import test from "node:test";

import { courseLevelIds } from "../src/learning/course-levels.ts";
import { goalIds, recommendCourses } from "../src/learning/course-recommendations.ts";
import { getCourseLessonCount } from "../src/learning/lessons.ts";

test("recommendations reflect the goal and the chosen experience", () => {
  assert.equal(recommendCourses("web", "beginner")[0].id, "javascript");
  assert.equal(recommendCourses("web", "intermediate")[0].id, "typescript");
  assert.equal(recommendCourses("backend", "advanced")[0].id, "go");
  assert.equal(recommendCourses("games", "beginner")[0].id, "csharp");
  assert.equal(recommendCourses("data", "beginner")[0].id, "python");
});

test("every goal recommends available lessons at each level without duplicate courses", () => {
  for (const goal of goalIds) {
    for (const level of courseLevelIds) {
      const courses = recommendCourses(goal, level);
      assert.ok(courses.length > 0);
      assert.equal(new Set(courses.map(course => course.id)).size, courses.length);
      for (const course of courses) {
        assert.ok(course.reason);
        assert.ok(course.lessons > 0);
        assert.equal(course.lessons, getCourseLessonCount(course.id, level));
      }
    }
  }
});
