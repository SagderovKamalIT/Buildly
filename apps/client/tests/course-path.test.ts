import assert from "node:assert/strict";
import test from "node:test";

import { courseSections } from "../src/learning/course-path.ts";
import { lessons, variableLessons } from "../src/learning/lessons.ts";

test("the course path covers every practice once in continuation order", () => {
  assert.equal(courseSections.length, 4);
  const topics = courseSections.flatMap(section => section.topics);
  const practice = topics.flatMap(topic => topic.nodes.filter(node => node.kind === "practice"));
  assert.deepEqual(practice.map(node => node.lesson.id), lessons.map(lesson => lesson.id));
  assert.deepEqual(topics[0].nodes.filter(node => node.kind === "practice").map(node => node.lesson), variableLessons);
});

test("each topic places its own audio lesson directly after the opening practice", () => {
  const topics = courseSections.flatMap(section => section.topics);
  assert.equal(topics.length, 9);
  for (const { id, nodes } of topics) {
    assert.equal(nodes[0].kind, "practice");
    assert.equal(nodes[1].kind, "audio");
    assert.deepEqual(nodes.filter(node => node.kind === "audio").map(node => node.podcast.id), [id]);
  }
});
