import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";

import { newSession } from "./auth/credentials.ts";
import { createAuthHandler } from "./auth/http.ts";
import { createYandexOAuth, yandexCallback } from "./auth/yandex.ts";

test("Yandex callback checks state and PKCE, links under a session, then signs in", async t => {
  const origin = "https://buildly.example";
  const user = { id: "local-user", email: "student@example.test" };
  const existing = newSession();
  const issued = newSession();
  const session = `__Host-buildly_session=${existing}`;
  let linked = false;
  let challenge = "";
  let exchanges = 0;
  let clientId = "test-client";
  const oauth = createYandexOAuth({
    origin, clientId, clientSecret: "test-secret", secret: "test-signing-key",
    async fetcher(url, options) {
      if (url === "https://oauth.yandex.ru/token") {
        assert.equal(options?.method, "POST");
        const body = options.body;
        assert.ok(body instanceof URLSearchParams);
        assert.equal(body.get("code"), "example-code");
        assert.equal(body.get("redirect_uri"), origin + yandexCallback);
        assert.equal(createHash("sha256").update(body.get("code_verifier") ?? "").digest("base64url"), challenge);
        exchanges++;
        return Response.json({ access_token: "mock-token" });
      }
      assert.equal(url, "https://login.yandex.ru/info?format=json");
      assert.deepEqual(options?.headers, { Authorization: "OAuth mock-token" });
      return Response.json({ id: "123456", client_id: clientId });
    },
  });
  const server = createServer(createAuthHandler({
    origin, sendCode: async () => {},
    store: {
      issue: async () => null, invalidate: async () => {}, verify: async () => null,
      userFor: async token => token === existing || token === issued ? user : null,
      revoke: async () => {},
    },
    yandex: {
      oauth,
      store: {
        hasYandex: async () => linked,
        linkYandex: async (subject, token) => {
          assert.equal(subject, "123456");
          assert.equal(token, existing);
          linked = true;
          return true;
        },
        signInWithYandex: async subject => linked && subject === "123456" ? issued : null,
      },
    },
  }));
  server.listen(0, "127.0.0.1");
  t.after(() => new Promise<void>(resolve => server.close(() => resolve())));
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const base = `http://127.0.0.1:${address.port}`;
  async function begin(cookie = "", source = origin, mode = cookie ? "link" : "sign-in") {
    return fetch(base + "/api/auth/yandex/start", {
      method: "POST", headers: { Origin: source, Cookie: cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
  }
  async function flow(cookie = "") {
    const response = await begin(cookie);
    assert.equal(response.status, 200);
    const url = new URL((await response.json()).authorizeUrl);
    const state = url.searchParams.get("state");
    assert.equal(url.origin, "https://oauth.yandex.ru");
    assert.equal(url.searchParams.get("code_challenge_method"), "S256");
    assert.equal(url.searchParams.get("scope"), "login:info");
    challenge = url.searchParams.get("code_challenge") ?? "";
    const transaction = response.headers.get("set-cookie");
    assert.ok(transaction?.includes("Secure") && transaction.includes("HttpOnly") && transaction.includes("SameSite=Lax"));
    assert.ok(state);
    return { state, transaction: transaction.split(";")[0] };
  }
  function callback(state: string, transaction: string, cookie = "") {
    return fetch(base + yandexCallback + "?code=example-code&state=" + state, {
      redirect: "manual", headers: { Cookie: [transaction, cookie].filter(Boolean).join("; ") },
    });
  }

  assert.equal((await begin("", "https://foreign.example")).status, 403);
  assert.equal((await begin("", origin, "link")).status, 409);
  const initial = await flow();
  assert.equal((await callback("wrong", initial.transaction)).headers.get("location"), "/sign-in?yandex=failed");
  assert.equal((await callback(initial.state, initial.transaction + "x")).headers.get("location"), "/sign-in?yandex=failed");
  assert.equal(exchanges, 0);
  assert.equal((await callback(initial.state, initial.transaction)).headers.get("location"), "/sign-in?yandex=unlinked");
  assert.equal(linked, false);

  const linking = await flow(session);
  assert.equal((await callback(linking.state, linking.transaction)).headers.get("location"), "/sign-in?yandex=failed");
  assert.equal(linked, false);
  assert.equal((await callback(linking.state, linking.transaction, session)).headers.get("location"), "/sign-in?yandex=linked");
  const status = await fetch(base + "/api/auth/me", { headers: { Cookie: session } });
  assert.deepEqual(await status.json(), { user, yandexEnabled: true, yandexLinked: true });

  const login = await flow();
  const signedIn = await callback(login.state, login.transaction);
  assert.equal(signedIn.headers.get("location"), "/sign-in?yandex=signed-in");
  assert.equal(signedIn.headers.get("referrer-policy"), "no-referrer");
  const cookies = signedIn.headers.getSetCookie();
  assert.ok(cookies.some(value => value.startsWith(`__Host-buildly_session=${issued}`)));
  assert.ok(cookies.some(value => value.startsWith("__Host-buildly_yandex=;") && value.includes("Max-Age=0")));
  clientId = "other-client";
  const foreign = await flow();
  assert.equal((await callback(foreign.state, foreign.transaction)).headers.get("location"), "/sign-in?yandex=failed");
});
