import assert from "node:assert/strict";
import test from "node:test";

import { courseSections } from "../src/learning/course-path.ts";
import { lessons, variableLessons } from "../src/learning/lessons.ts";

test("the course path covers every lesson once in continuation order", () => {
  assert.equal(courseSections.length, 4);
  assert.deepEqual(courseSections.flatMap(section => section.topics.flatMap(topic => topic.nodes.map(node => node.lesson.id))),
    lessons.map(lesson => lesson.id));
  assert.deepEqual(courseSections[0].topics[0].nodes.map(node => node.lesson), variableLessons);
});
