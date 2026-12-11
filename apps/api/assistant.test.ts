import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import test from "node:test";

const endpoint = "http://127.0.0.1:18787/assistant";
const code = "buildly-integration-test-code";

test("assistant validates requests and returns contextual model text or a provider error", { timeout: 10_000 }, async () => {
  const providerStub = `
    import assert from "node:assert/strict";
    let calls = 0;
    globalThis.fetch = async (url, options) => {
      assert.equal(url, "https://ai.api.cloud.yandex.net/v1/responses");
      assert.equal(options.headers.Authorization, "Api-Key test");
      assert.equal(options.headers["x-folder-id"], "test-folder");
      const { input, model, store, reasoning } = JSON.parse(options.body);
      const context = JSON.parse(input);
      assert.equal(model, "gpt://test-folder/deepseek-v4.1-flash");
      assert.deepEqual(reasoning, { effort: "none" });
      assert.equal(store, false);
      assert.equal(context.lesson.id, "variables");
      assert.equal(context.selectedAnswer, "2");
      assert.equal(context.question, "Почему не 2?");
      if (++calls === 2) return new Response(null, { status: 429 });
      return Response.json({ output: [{ type: "message", role: "assistant", content: [
        { type: "output_text", text: "Посмотри на последнее присваивание." },
      ] }] });
    };
  `;
  const preload = `data:text/javascript,${encodeURIComponent(providerStub)}`;
  const child = spawn(process.execPath, ["--import", preload, "apps/api/assistant.ts"], {
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, BUILDLY_ASSISTANT_PROVIDER: "yandex", YANDEX_API_KEY: "test", YANDEX_FOLDER_ID: "test-folder", YANDEX_MODEL: "",
      BUILDLY_ASSISTANT_CODE: code, BUILDLY_API_PORT: "18787", BUILDLY_WEB_ORIGIN: "http://localhost:8081" },
  });
  const exit = once(child, "exit");
  try {
    await Promise.race([
      once(child.stdout, "data"),
      exit.then(() => { throw new Error("Assistant did not start"); }),
    ]);
    const rejectedOrigin = await fetch(endpoint, { headers: { Origin: "https://example.invalid" } });
    assert.equal(rejectedOrigin.status, 403);
    const preflight = await fetch(endpoint, { method: "OPTIONS", headers: { Origin: "http://localhost:8081" } });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get("access-control-allow-origin"), "http://localhost:8081");
    assert.equal((await fetch(endpoint, { method: "POST" })).status, 401);
    const headers = { Authorization: `Bearer ${code}`, "Content-Type": "application/json" };
    assert.equal((await fetch(endpoint, {
      method: "POST", headers, body: JSON.stringify({ question: "" }),
    })).status, 400);
    assert.equal((await fetch(endpoint, {
      method: "POST", headers, body: JSON.stringify({ question: "x".repeat(9000) }),
    })).status, 400);
    const request = {
      method: "POST",
      headers,
      body: JSON.stringify({ question: "Почему не 2?", lessonId: "variables", choice: 0 }),
    };
    const accepted = await fetch(endpoint, request);
    assert.equal(accepted.status, 200);
    assert.deepEqual(await accepted.json(), { answer: "Посмотри на последнее присваивание." });
    const unavailable = await fetch(endpoint, request);
    assert.equal(unavailable.status, 502);
    assert.deepEqual(await unavailable.json(), { error: "Модель недоступна. Попробуй позже." });
  } finally {
    child.kill();
    await exit;
  }
});
