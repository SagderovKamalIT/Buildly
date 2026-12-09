import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import test from "node:test";

const endpoint = "http://127.0.0.1:18787/assistant";
const code = "buildly-integration-test-code";

test("assistant rejects unsupported origins, missing authorization and invalid input", async () => {
  const child = spawn(process.execPath, ["apps/api/assistant.ts"], {
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, OPENAI_API_KEY: "test", OPENAI_MODEL: "test",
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
  } finally {
    child.kill();
    await exit;
  }
});
