import assert from "node:assert/strict";
import test from "node:test";

import { readLearningProgress, recordCompletion, summarizeActivity } from "../src/learning/activity.ts";
import { lessons } from "../src/learning/lessons.ts";

test("legacy progress is retained and repeats do not create activity", () => {
  const progress = readLearningProgress('["variables"]');
  assert.deepEqual(progress, { completed: ["variables"], days: {} });
  assert.equal(recordCompletion(progress, lessons[0], lessons[0].correct), progress);
  const types = lessons.find(lesson => lesson.id === "types");
  assert.ok(types);
  const next = recordCompletion(progress, types, types.correct, new Date(2026, 11, 10, 12));
  assert.deepEqual(readLearningProgress(JSON.stringify(next)), { completed: ["variables", "types"], days: { types: "2026-12-10" } });
});

test("streak counts unique consecutive local days and survives until the next day", () => {
  const days = { variables: "2026-12-07", types: "2026-12-08", arrays: "2026-12-08" };
  const summary = summarizeActivity(days, new Date(2026, 11, 9));
  assert.equal(summary.streak, 2);
  assert.equal(summary.weekTotal, 3);
  assert.deepEqual(summary.week.map(day => day.complete), [true, true, false, false, false, false, false]);
  assert.equal(summarizeActivity(days, new Date(2026, 11, 10)).streak, 0);
});
