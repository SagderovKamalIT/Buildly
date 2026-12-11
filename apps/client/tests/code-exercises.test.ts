import assert from "node:assert/strict";
import test from "node:test";

import { lessons } from "../src/learning/lessons.ts";
import { checkCodeExercise, checkLessonPractice, getCodeExercise, maxCodeLength } from "../src/learning/code-exercises.ts";

test("every lesson has a coding exercise", () => {
  for (const lesson of lessons) assert.ok(getCodeExercise(lesson.id), lesson.id);
});

test("lesson practice requires both the correct quiz answer and valid code", () => {
  const [lesson] = lessons;
  const practice = { answer: lesson.correct, source: 'let name = "Buildly";' };
  assert.equal(checkLessonPractice(lesson, practice), true);
  assert.equal(checkLessonPractice(lesson, { ...practice, answer: -1 }), false);
  assert.equal(checkLessonPractice(lesson, { ...practice, source: "let name = 0;" }), false);
});

test("each additional exercise accepts its intended code and rejects appended statements", () => {
  const cases = {
    "types-typeof": "console.log(typeof ready);",
    "types-number": "const amount = Number(input);",
    "operators-precedence": "console.log((2 + 5) * 4);",
    "operators-equality": "console.log(score === 10);",
    "strings-length": "console.log(name.length);",
    "strings-includes": 'console.log(title.includes("JS"));',
    "logic-or": "console.log(member || guest);",
    "logic-grouping": "console.log((member || guest) && open);",
    "conditions-else-if": 'else if (score >= 4) { console.log("B"); }',
    "conditions-boundaries": 'if (points >= 10) { console.log("Пройдено"); }',
    "ternary-numbers": "const discount = member ? 10 : 0;",
    "ternary-expression": 'const label = score >= 8 ? "ОК" : "Ещё";',
    "arrays-length": "console.log(names[names.length - 1]);",
    "arrays-push": 'topics.push("JS");',
    "functions-parameters": "console.log(add(4, 7));",
    "functions-return-value": "const area = square(4);",
  };
  for (const [id, source] of Object.entries(cases)) {
    assert.ok(checkCodeExercise(id, source), id);
    assert.equal(checkCodeExercise(id, source + "\nconsole.log(0);"), false, id);
  }
});

test("accepts a single let declaration with either quote style", () => {
  assert.ok(checkCodeExercise("variables", 'let name = "Buildly";'));
  assert.ok(checkCodeExercise("variables", "  let name = 'Buildly'\n"));
  assert.ok(checkCodeExercise("variables", 'let name=\n"Buildly"'));
});

test("new variable lessons check each concept without executing submitted code", () => {
  const cases = [
    ["variables-assignment", "points = points + 3;", "points = 3;"],
    ["variables-const", 'const course = "JavaScript";', 'let course = "JavaScript";'],
    ["variables-names", "let totalScore = 0;", "let totalscore = 0;"],
    ["variables-review", "score = bonus + score;", "bonus = score + bonus;"],
  ];
  for (const [id, valid, invalid] of cases) {
    assert.ok(checkCodeExercise(id, valid));
    assert.equal(checkCodeExercise(id, invalid), false);
    assert.equal(checkCodeExercise(id, valid + " console.log(score);"), false);
  }
});

test("rejects malformed or additional statements", () => {
  for (const invalid of [
    "", 'const name = "Buildly"', 'let username = "Buildly"', "let name = Buildly",
    'let name = "buildly"', "let name = 'Buildly\"", 'let name = "Buildly"; name = "Other";',
    'let name = "Buildly" + ""', " ".repeat(maxCodeLength + 1),
  ]) assert.equal(checkCodeExercise("variables", invalid), false, invalid);
});

test("checks types, operators, conditions, logical expressions, ternaries and functions", () => {
  const cases = [
    ["types", "console.log(typeof (score));", "console.log(score);"],
    ["operators", "console.log(total % 5);", "console.log(total / 5);"],
    ["logical-operators", "console.log(hasAccess && !isPaused);", "console.log(hasAccess || !isPaused);"],
    ["conditions", 'if (xp > 10) { console.log("Бонус"); }', 'if (xp >= 10) { console.log("Бонус"); }'],
    ["ternary-operator", 'const result = score >= 8 ? "Пройдено" : "Попробуй ещё";', 'const result = score >= 8 ? "Попробуй ещё" : "Пройдено";'],
    ["functions", "function double(value) { return value * 2; }", "function double(value) { return\nvalue * 2; }"],
  ];
  for (const [lesson, correct, wrong] of cases) {
    assert.equal(checkCodeExercise(lesson, correct), true, lesson);
    assert.equal(checkCodeExercise(lesson, wrong), false, lesson);
    assert.equal(checkCodeExercise(lesson, correct + "console.log(0);"), false, lesson);
  }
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
