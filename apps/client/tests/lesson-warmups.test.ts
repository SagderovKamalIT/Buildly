import assert from "node:assert/strict";
import test from "node:test";

import { lessons } from "../src/learning/lessons.ts";
import { getLessonWarmup, isWarmupCorrect } from "../src/learning/lesson-warmups.ts";

test("interactive warmups belong to lessons and require the right tokens in order", () => {
  for (const id of ["variables", "conditions", "arrays"]) {
    assert.ok(lessons.some(lesson => lesson.id === id));
    const warmup = getLessonWarmup(id);
    assert.ok(warmup);
    const slots = warmup.lines.flatMap(line => [...line.matchAll(/\{(\d+)\}/g)].map(match => Number(match[1])));
    assert.deepEqual(slots, warmup.answers.map((_, index) => index));
    assert.ok(warmup.answers.every(token => warmup.options.includes(token)));
    assert.ok(isWarmupCorrect(warmup, warmup.answers));
    assert.equal(isWarmupCorrect(warmup, [warmup.answers[0]]), false);
    assert.equal(isWarmupCorrect(warmup, [undefined, warmup.answers[1]]), false);
    assert.equal(isWarmupCorrect(warmup, [...warmup.answers].reverse()), false);
  }
  assert.equal(getLessonWarmup("functions"), undefined);
  assert.equal(getLessonWarmup("toString"), undefined);
});
