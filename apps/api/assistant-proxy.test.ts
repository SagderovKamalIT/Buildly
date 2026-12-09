import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rmdir, unlink, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { assistantProxy } from "../client/scripts/assistant-proxy.cjs";

async function listen(server: Server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address === "object");
  return address.port;
}

test("local browser gets an answer without receiving the server code", { timeout: 10_000 }, async () => {
  const temp = await mkdtemp(join(tmpdir(), "buildly-proxy-"));
  const file = join(temp, ".env");
  const code = "buildly-test-only-proxy-code";
  const upstream = createServer((request, response) => {
    const authorized = request.headers.authorization === `Bearer ${code}`;
    response.writeHead(authorized ? 200 : 401, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ answer: "Проверь последнее присваивание." }));
  });
  const proxy = createServer((request, response) => void assistantProxy(request, response, file));
  try {
    const upstreamPort = await listen(upstream);
    await writeFile(file, `BUILDLY_ASSISTANT_CODE=${code}\nBUILDLY_API_PORT=${upstreamPort}\n`);
    const url = `http://127.0.0.1:${await listen(proxy)}`;
    const ask = (origin: string) => fetch(url, {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify({ question: "Почему не 2?" }),
    });
    assert.equal((await ask("https://example.invalid")).status, 403);
    const answer = await ask(url);
    assert.equal(answer.status, 200);
    assert.deepEqual(await answer.json(), { answer: "Проверь последнее присваивание." });
  } finally {
    proxy.close();
    upstream.close();
    await unlink(file);
    await rmdir(temp);
  }
});
