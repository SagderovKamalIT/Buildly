import assert from "node:assert/strict";
import test from "node:test";

import {
  beginCourseSelection, cancelCourseSelection, consumeCourseConfirmation, finishCourseSelection,
} from "../src/learning/course-entry.ts";

test("course confirmation is available only once after completing first-time selection", () => {
  assert.equal(consumeCourseConfirmation(), false);
  assert.equal(finishCourseSelection(), "/lessons");
  beginCourseSelection();
  assert.equal(consumeCourseConfirmation(), false);
  assert.equal(finishCourseSelection(), "/home");
  assert.equal(finishCourseSelection(), "/home");
  assert.equal(consumeCourseConfirmation(), true);
  assert.equal(consumeCourseConfirmation(), false);
  assert.equal(finishCourseSelection(), "/lessons");
  beginCourseSelection();
  cancelCourseSelection();
  assert.equal(finishCourseSelection(), "/lessons");
});
