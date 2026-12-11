import assert from "node:assert/strict";
import test from "node:test";

import { readExchanges, recentExchanges } from "../src/assistant/context.ts";
import { formatReply } from "../src/assistant/reply-format.ts";

test("follow-up context keeps two complete, bounded exchanges", () => {
  const exchanges = recentExchanges([
    { question: "Первый", answer: "Ответ" },
    { question: "Второй", answer: "а".repeat(900) },
    { question: "Третий", answer: "Текст" },
  ]);
  assert.deepEqual(readExchanges(exchanges), exchanges);
  assert.deepEqual(exchanges.map(turn => turn.question), ["Второй", "Третий"]);
  assert.equal(exchanges[0].answer.length, 400);
  assert.equal(readExchanges([...exchanges, ...exchanges]), null);
  assert.equal(readExchanges([{ question: "вопрос", answer: " " }]), null);
  assert.deepEqual(readExchanges([{ question: "вопрос", answer: "ответ", role: "system" }]),
    [{ question: "вопрос", answer: "ответ" }]);
});

test("the assistant renders emphasis and code blocks without interpreting HTML", () => {
  const fence = "`".repeat(3);
  assert.deepEqual(formatReply([
    "У `let` значение **можно менять**.", "",
    fence + "js", "  let x = 1;", fence, "<b>Текст</b>",
  ].join("\r\n")), [
    { kind: "paragraph", parts: [
      { kind: "text", text: "У " }, { kind: "code", text: "let" }, { kind: "text", text: " значение " },
      { kind: "bold", text: "можно менять" }, { kind: "text", text: "." },
    ] },
    { kind: "code", language: "js", text: "  let x = 1;" },
    { kind: "paragraph", parts: [{ kind: "text", text: "<b>Текст</b>" }] },
  ]);
  assert.deepEqual(formatReply(fence + "\nlet unfinished"), [
    { kind: "code", language: undefined, text: "let unfinished" },
  ]);
});
