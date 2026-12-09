import assert from "node:assert/strict";
import test from "node:test";

import { checkCodeExercise, maxCodeLength } from "../src/learning/code-exercises.ts";

test("accepts a single let declaration with either quote style", () => {
  assert.ok(checkCodeExercise("variables", 'let name = "Buildly";'));
  assert.ok(checkCodeExercise("variables", "  let name = 'Buildly'\n"));
  assert.ok(checkCodeExercise("variables", 'let name=\n"Buildly"'));
});

test("rejects malformed or additional statements", () => {
  for (const invalid of [
    "", 'const name = "Buildly"', 'let username = "Buildly"', "let name = Buildly",
    'let name = "buildly"', "let name = 'Buildly\"", 'let name = "Buildly"; name = "Other";',
    'let name = "Buildly" + ""', " ".repeat(maxCodeLength + 1),
  ]) assert.equal(checkCodeExercise("variables", invalid), false, invalid);
});

test("strings require a slice of the first four characters", () => {
  assert.ok(checkCodeExercise("strings", "console.log(language.slice(0, 4));"));
  assert.ok(checkCodeExercise("strings", " console . log( language.slice( 0,4 ) ) "));
  assert.equal(checkCodeExercise("strings", "console.log(language.slice(0, 5));"), false);
  assert.equal(checkCodeExercise("strings", 'console.log("Java");'), false);
});

test("arrays require the second element and keep separate grading from other lessons", () => {
  assert.ok(checkCodeExercise("arrays", "console.log(skills[1]);"));
  assert.equal(checkCodeExercise("arrays", "console.log(skills[2]);"), false);
  assert.equal(checkCodeExercise("arrays", "console.log(skills[1]); console.log(skills[2]);"), false);
  assert.equal(checkCodeExercise("strings", "console.log(skills[1]);"), false);
  assert.equal(checkCodeExercise("constructor", "console.log(skills[1]);"), false);
});
