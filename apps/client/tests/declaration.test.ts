import assert from "node:assert/strict";
import test from "node:test";

import { checkDeclaration, declarationExercise } from "../src/learning/declaration.ts";

test("accepts a single let declaration with either quote style", () => {
  assert.ok(checkDeclaration('let name = "Buildly";'));
  assert.ok(checkDeclaration("  let name = 'Buildly'\n"));
  assert.ok(checkDeclaration('let name=\n"Buildly"'));
});

test("rejects other declarations, values, malformed quotes and additional statements", () => {
  for (const invalid of [
    "", 'const name = "Buildly"', 'let username = "Buildly"', "let name = Buildly",
    'let name = "buildly"', "let name = 'Buildly\"", 'let name = "Buildly"; name = "Other";',
    'let name = "Buildly" + ""', " ".repeat(declarationExercise.maxLength + 1),
  ]) assert.equal(checkDeclaration(invalid), false, invalid);
});
