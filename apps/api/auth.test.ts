import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";

import { codeDigest, matchesCode, newSession } from "./auth/credentials.ts";
import { createAuthHandler } from "./auth/http.ts";

test("email login keeps credentials server-side and protects the cookie flow", async () => {
  const challengeId = "1b26d281-9f2d-4779-b77e-20b68a8a0142";
  const origin = "https://buildly.example";
  const user = { id: "local-test-user", email: "student@example.test" };
  const token = newSession();
  let emailedCode = "";
  let digest: Buffer | undefined;
  let active = false;
  const server = createServer(createAuthHandler({
    origin,
    store: {
      async issue(email, code) {
        assert.equal(email, user.email);
        digest = codeDigest("test-secret", challengeId, code);
        return challengeId;
      },
      async invalidate() { digest = undefined; },
      async verify(id, code) {
        if (!digest || id !== challengeId || !matchesCode(digest, codeDigest("test-secret", id, code))) return null;
        digest = undefined;
        active = true;
        return { user, token, newAccount: true };
      },
      async userFor(value) { return active && value === token ? user : null; },
      async revoke(value) { if (value === token) active = false; },
    },
    async sendCode(email, code) {
      assert.equal(email, user.email);
      emailedCode = code;
    },
  }));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const base = `http://127.0.0.1:${address.port}/api/auth`;
  const post = (path: string, value: object, source = origin, cookie = "") => fetch(base + path, {
    method: "POST",
    headers: { Origin: source, "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(value),
  });
  try {
    assert.equal((await post("/request-code", { email: user.email }, "https://other.example")).status, 403);
    const requested = await post("/request-code", { email: " Student@EXAMPLE.test " });
    assert.equal(requested.status, 202);
    assert.deepEqual(await requested.json(), { challengeId });
    assert.match(emailedCode, /^\d{6}$/u);
    const wrong = emailedCode === "000000" ? "000001" : "000000";
    assert.equal((await post("/verify-code", { challengeId, code: wrong })).status, 401);
    const verified = await post("/verify-code", { challengeId, code: emailedCode });
    assert.equal(verified.status, 200);
    assert.deepEqual(await verified.json(), { user, newAccount: true });
    const setCookie = verified.headers.get("set-cookie");
    assert.ok(setCookie?.includes("HttpOnly") && setCookie.includes("Secure") && setCookie.includes("SameSite=Lax"));
    const cookie = setCookie.split(";")[0];
    assert.equal((await post("/verify-code", { challengeId, code: emailedCode })).status, 401);
    assert.deepEqual(await (await fetch(base + "/me", { headers: { Cookie: cookie } })).json(), { user });
    assert.equal((await post("/logout", {}, "https://other.example", cookie)).status, 403);
    const loggedOut = await post("/logout", {}, origin, cookie);
    assert.match(loggedOut.headers.get("set-cookie") ?? "", /Max-Age=0/u);
    assert.deepEqual(await (await fetch(base + "/me", { headers: { Cookie: cookie } })).json(), { user: null });
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});

test("auth without a configured local mailer rejects code requests before creating a challenge", async t => {
  const origin = "http://localhost:8082";
  const server = createServer(createAuthHandler({
    origin,
    store: {
      issue: async () => assert.fail("must not create a challenge without SMTP"),
      invalidate: async () => {},
      verify: async () => null,
      userFor: async () => null,
      revoke: async () => {},
    },
  }));
  server.listen(0, "127.0.0.1");
  t.after(() => new Promise<void>(resolve => server.close(() => resolve())));
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const base = `http://127.0.0.1:${address.port}/api/auth`;
  assert.deepEqual(await (await fetch(base + "/me")).json(), { user: null, emailEnabled: false });
  const result = await fetch(base + "/request-code", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ email: "student@example.test" }),
  });
  assert.equal(result.status, 503);
  assert.deepEqual(await result.json(), { error: "Отправка кодов по почте ещё не настроена." });
});
