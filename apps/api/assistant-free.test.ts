import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import test from "node:test";

const providers = [
  ["openrouter", "https://openrouter.ai/api/v1/chat/completions", "qwen/qwen3-coder:free", 18788],
  ["zveno", "https://api.zveno.ai/v1/chat/completions", "openrouter/free", 18789],
] as const;

for (const [provider, url, model, port] of providers) {
  test(`${provider} requires a Buildly session and only uses the free route`, { timeout: 10_000 }, async () => {
    const origin = "https://buildly.example";
    const stub = `
      import assert from "node:assert/strict";
      let calls = 0;
      globalThis.fetch = async (target, options) => {
        if (target === "http://127.0.0.1:8788/api/auth/me") {
          if (options.headers.Cookie === "session=offline") return new Response(null, {status: 503});
          return Response.json({ user: options.headers.Cookie === "session=valid" ? { id: "local-user" } : null });
        }
        assert.equal(target, ${JSON.stringify(url)});
        assert.deepEqual(options.headers, { Authorization: "Bearer mock-key", "Content-Type": "application/json" });
        assert.equal(options.redirect, "error");
        const body = JSON.parse(options.body);
        assert.equal(body.model, ${JSON.stringify(model)});
        assert.equal(body.max_tokens, 800);
        assert.match(body.messages[0].content, /Отвечай по-русски/);
        const context = JSON.parse(body.messages[1].content);
        assert.equal(context.lesson.id, "variables");
        assert.ok(!("correct" in context.lesson));
        assert.equal(context.selectedAnswer, "2");
        assert.equal(context.question, "Почему не 2?");
        assert.deepEqual(context.previousTurns, [{ question: "Что такое let?", answer: "Объявляет переменную." }]);
        if (++calls > 1) return new Response(null, { status: 429 });
        return Response.json({ choices: [{ message: { content: "Проверь последнее присваивание." } }] });
      };
    `;
    const child = spawn(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(stub)}`, "apps/api/assistant.ts"], {
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env, OPENROUTER_API_KEY: "mock-key", ZVENOAI_API_KEY: "mock-key",
        BUILDLY_ASSISTANT_PROVIDER: provider, BUILDLY_ASSISTANT_REQUIRE_SESSION: "1",
        BUILDLY_WEB_ORIGIN: origin, BUILDLY_API_PORT: String(port), BUILDLY_ASSISTANT_CODE: "",
      },
    });
    const exit = once(child, "exit");
    try {
      await Promise.race([once(child.stdout, "data"), exit.then(() => { throw new Error("Assistant did not start"); })]);
      const post = (cookie?: string, source = origin, previousTurns: unknown = [
        { question: "Что такое let?", answer: "Объявляет переменную." },
      ]) => fetch(`http://127.0.0.1:${port}/assistant`, {
        method: "POST",
        headers: { Origin: source, "Content-Type": "application/json", ...(cookie && { Cookie: cookie }) },
        body: JSON.stringify({ question: "Почему не 2?", lessonId: "variables", choice: 0, previousTurns }),
      });
      assert.equal((await post("session=valid", "https://other.example")).status, 403);
      assert.equal((await post()).status, 401);
      assert.equal((await post("session=expired")).status, 401);
      assert.equal((await post("session=offline")).status, 503);
      assert.equal((await post("session=valid", origin, [{ question: "x", answer: "x".repeat(401) }])).status, 400);
      const accepted = await post("session=valid");
      assert.equal(accepted.status, 200);
      assert.deepEqual(await accepted.json(), { answer: "Проверь последнее присваивание." });
      assert.equal((await post("session=valid")).status, 429);
    } finally {
      child.kill();
      await exit;
    }
  });
}
