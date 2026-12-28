import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { request } from "node:https";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const release = process.argv[2];
assert.match(release ?? "", /^\/srv\/buildly\/releases\/[a-f0-9]{7,40}$/u);
assert.ok(process.env.BUILDLY_DB_PASSWORD, "Missing database owner credential.");
const api = resolve(release, "apps/api");
const { Client } = createRequire(resolve(api, "package.json"))("pg");
const { newSession, sessionDigest } = await import(pathToFileURL(resolve(api, "auth/credentials.ts")));
const { countCourseLessons, lessonXp } = await import(pathToFileURL(resolve(release, "apps/client/src/learning/lessons.ts")));
const host = "buildly-online.ru";
const account = randomUUID();
const [session, secondSession] = [newSession(), newSession()];
const authDb = connectTo("buildly");
const progressDb = connectTo("buildly_progress");
let inserted = false;
let connectedAuth = false;
let connectedProgress = false;

function connectTo(database) {
  const url = new URL(`postgresql://buildly@127.0.0.1:5432/${database}`);
  url.password = process.env.BUILDLY_DB_PASSWORD;
  return new Client({ connectionString: url.href });
}

function call(path, body, token = session) {
  return new Promise((resolve, reject) => {
    const data = body && JSON.stringify(body);
    const headers = { Host: host, Cookie: `__Host-buildly_session=${token}` };
    if (data) Object.assign(headers, {
      Origin: `https://${host}`, "Content-Type": "application/json", "Content-Length": Buffer.byteLength(data),
    });
    const req = request({
      hostname: "127.0.0.1", servername: host, port: 443, path, headers, method: data ? "POST" : "GET",
    }, res => {
      res.setEncoding("utf8");
      let payload = "";
      res.on("data", chunk => { payload += chunk; });
      res.on("error", reject);
      res.on("end", () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(payload) }); }
        catch { reject(new Error(`Expected JSON from ${path}`)); }
      });
    });
    req.on("error", reject);
    req.setTimeout(8000, () => req.destroy(new Error(`HTTPS timeout for ${path}`)));
    req.end(data);
  });
}

async function progress(input, status = 200, token) {
  const result = await call("/api/auth/progress", input && { ...input, userId: account }, token);
  assert.equal(result.status, status);
  return result.data;
}

try {
  await authDb.connect();
  connectedAuth = true;
  await progressDb.connect();
  connectedProgress = true;
  await authDb.query("INSERT INTO auth_users (id, email) VALUES ($1, $2)", [account, `release-qa-${account}@buildly.invalid`]);
  inserted = true;
  for (const token of [session, secondSession]) {
    await authDb.query(
      "INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '5 minutes')",
      [sessionDigest(token), account],
    );
  }
  const me = await call("/api/auth/me");
  assert.equal(me.status, 200);
  assert.ok(me.data.user?.id === account, "QA session was not recognized.");
  assert.deepEqual((await progress()).progress, { completed: [], days: {} });

  const first = { lessonId: "javascript-reduce", answer: 2, source: "const sum = scores.reduce((total, score) => total + score, 0);" };
  const next = { lessonId: "javascript-closures", answer: 2, source: "function multiplier(factor) { return value => value * factor; }" };
  await progress({ lessonId: first.lessonId, answer: first.answer }, 400);
  await progress(next, 409);
  assert.deepEqual(await progress({ ...first, answer: 0 }), { correct: false });
  assert.deepEqual(await progress({ ...first, source: "const sum = 0;" }), { correct: false });
  assert.deepEqual((await progress()).progress.completed, []);

  const firstSave = await progress(first);
  assert.equal(firstSave.correct, true);
  assert.deepEqual(firstSave.progress.completed, [first.lessonId]);
  assert.match(firstSave.progress.days[first.lessonId], /^\d{4}-\d{2}-\d{2}$/u);
  assert.deepEqual(await progress(first), firstSave);
  const secondRead = (await progress(undefined, 200, secondSession)).progress;
  assert.deepEqual(secondRead, firstSave.progress);
  assert.equal(countCourseLessons(secondRead.completed, "javascript", "advanced") * lessonXp, 20);
  assert.equal(countCourseLessons(secondRead.completed, "javascript", "beginner") * lessonXp, 0);

  const secondSave = await progress(next, 200, secondSession);
  assert.equal(secondSave.correct, true);
  const finalRead = (await progress()).progress;
  assert.deepEqual(finalRead.completed.toSorted(), [first.lessonId, next.lessonId].toSorted());
  assert.equal(countCourseLessons(finalRead.completed, "javascript", "advanced") * lessonXp, 40);
  assert.equal(countCourseLessons(finalRead.completed, "javascript", "intermediate") * lessonXp, 0);

  const assistant = await call("/api/assistant", { question: "Как работают массивы?" });
  assert.equal(assistant.status, 200);
  assert.match(assistant.data.answer, /Из материалов курса/u);
} finally {
  try {
    if (inserted) {
      try { await progressDb.query("DELETE FROM lesson_completions WHERE user_id = $1", [account]); }
      finally { await authDb.query("DELETE FROM auth_users WHERE id = $1", [account]); }
    }
  } finally {
    await Promise.all([connectedAuth && authDb.end(), connectedProgress && progressDb.end()]);
  }
}
console.log("BUILDLY_ACCOUNT_PROGRESS_XP_OK 0_to_20_to_40 duplicate=unchanged other_levels=0 assistant=200 qa=cleaned");
