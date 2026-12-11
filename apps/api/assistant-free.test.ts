import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import test from "node:test";

const providers = [
  ["openrouter", "https://openrouter.ai/api/v1/chat/completions", "openrouter/free", 18788],
  ["zveno", "https://api.zveno.ai/v1/chat/completions", "openrouter/free", 18789],
] as const;

for (const [provider, url, model, port] of providers) {
  test(`${provider} requires a Buildly session and only uses the free route`, { timeout: 10_000 }, async () => {
    const origin = "https://buildly.example";
    const stub = `
      import assert from "node:assert/strict";
      let primaryCalls = 0;
      const primary = ${JSON.stringify(url)};
      const standby = ${JSON.stringify(providers.find(item => item[0] !== provider)![1])};
      globalThis.fetch = async (target, options) => {
        if (target === "http://127.0.0.1:8788/api/auth/me") {
          if (options.headers.Cookie === "session=offline") return new Response(null, {status: 503});
          return Response.json({ user: options.headers.Cookie === "session=valid" ? { id: "local-user" } : null });
        }
        assert.ok(target === primary || target === standby, "Only free gateways are allowed");
        assert.deepEqual(options.headers, {
          Authorization: target === primary ? "Bearer mock-primary" : "Bearer mock-standby",
          "Content-Type": "application/json",
        });
        assert.equal(options.redirect, "error");
        const body = JSON.parse(options.body);
        assert.equal(body.model, ${JSON.stringify(model)});
        assert.equal(body.max_tokens, 800);
        assert.match(body.messages[0].content, /Отвечай по-русски/);
        const context = JSON.parse(body.messages[1].content);
        if (context.question !== "Почему не 2?") {
          assert.equal(target, standby, "Skip primary during Retry-After");
          return new Response(null, { status: ${JSON.stringify(provider)} === "zveno" ? 403 : 429 });
        }
        assert.equal(context.lesson.id, "variables");
        assert.ok(!("correct" in context.lesson));
        assert.equal(context.selectedAnswer, "2");
        assert.equal(context.question, "Почему не 2?");
        assert.deepEqual(context.previousTurns, [{ question: "Что такое let?", answer: "Объявляет переменную." }]);
        if (target === primary && ++primaryCalls === 2) {
          if (${JSON.stringify(provider)} === "openrouter") return Response.json({ error: { message: "Invalid response" } });
          throw new DOMException("Test timeout", "TimeoutError");
        }
        if (target === primary && primaryCalls > 2) return new Response(null, { status: 429, headers: { "Retry-After": "120" } });
        const content = target === primary ? "Проверь последнее присваивание." : "Подсказка от резерва.";
        return Response.json({ choices: [{ message: { content } }] });
      };
    `;
    const child = spawn(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(stub)}`, "apps/api/assistant.ts"], {
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        OPENROUTER_API_KEY: provider === "openrouter" ? "mock-primary" : "mock-standby",
        ZVENOAI_API_KEY: provider === "zveno" ? "mock-primary" : "mock-standby",
        YANDEX_API_KEY: "mock-paid",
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
      for (let attempt = 0; attempt < 2; attempt++) {
        const backup = await post("session=valid");
        assert.equal(backup.status, 200);
        assert.deepEqual(await backup.json(), { answer: "Подсказка от резерва." });
      }
      const ask = (question: string, lessonId?: string) => fetch(`http://127.0.0.1:${port}/assistant`, {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json", Cookie: "session=valid" },
        body: JSON.stringify({ question, lessonId }),
      });
      const course = await ask("Как работают массивы?");
      assert.equal(course.status, 200);
      const { answer } = await course.json();
      assert.match(answer, /Из материалов курса/);
      assert.match(answer, /индекс/i);
      assert.match(answer, /```javascript/);
      const comparison = await ask("Чем let отличается от const в JavaScript?");
      assert.equal(comparison.status, 200);
      assert.match((await comparison.json()).answer, /переприсваивать её нельзя/);
      const closure = await ask("Что такое замыкание в JavaScript?");
      assert.equal(closure.status, 200);
      assert.match((await closure.json()).answer, /console\.log\(next\(\)\); \/\/ 2/);
      const unavailable = await ask("Как начать разбираться в массивах JavaScript?");
      assert.equal(unavailable.status, 200);
      assert.match((await unavailable.json()).answer, /Из материалов курса/);
      const hint = await ask("Подскажи", "variables");
      assert.equal(hint.status, 200);
      assert.match((await hint.json()).answer, /последнее присваивание/i);
      assert.equal((await ask("Что такое event loop?")).status, provider === "zveno" ? 502 : 429);
    } finally {
      child.kill();
      await exit;
    }
  });
}
