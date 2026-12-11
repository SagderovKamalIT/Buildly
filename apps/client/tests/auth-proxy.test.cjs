const assert = require("node:assert/strict");
const { once } = require("node:events");
const { createServer } = require("node:http");
const test = require("node:test");
const { authProxy } = require("../scripts/auth-proxy.cjs");

async function listen(t, handler) {
  const server = createServer(handler);
  server.listen(0, "127.0.0.1");
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, "listening");
  return server.address().port;
}

test("local auth proxy forwards the origin, body and session cookie", async t => {
  const cookie = "test_session=value";
  const setCookie = cookie + "; HttpOnly; SameSite=Lax";
  let received;
  const upstreamPort = await listen(t, async (request, response) => {
    if (request.url === "/api/auth/yandex/callback?code=example&state=state") {
      response.writeHead(303, { Location: "/sign-in?yandex=linked", "Referrer-Policy": "no-referrer" }).end();
      return;
    }
    let body = "";
    for await (const chunk of request) body += chunk;
    received = [request.method, request.url, request.headers.origin, request.headers.cookie, body];
    response.writeHead(200, { "Set-Cookie": setCookie }).end("{}");
  });
  const proxyPort = await listen(t, (request, response) => {
    if (!authProxy(request, response, upstreamPort)) response.writeHead(404).end();
  });
  const origin = `http://127.0.0.1:${proxyPort}`;
  const body = JSON.stringify({ challengeId: "test", code: "123456" });
  const response = await fetch(origin + "/api/auth/verify-code", {
    method: "POST",
    headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json" },
    body,
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("set-cookie"), setCookie);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), {});
  assert.deepEqual(received, ["POST", "/api/auth/verify-code", origin, cookie, body]);
  assert.equal((await fetch(origin + "/api/auth/unknown")).status, 404);
  const callback = await fetch(origin + "/api/auth/yandex/callback?code=example&state=state", { redirect: "manual" });
  assert.equal(callback.status, 303);
  assert.equal(callback.headers.get("location"), "/sign-in?yandex=linked");
  assert.equal(callback.headers.get("referrer-policy"), "no-referrer");
});
