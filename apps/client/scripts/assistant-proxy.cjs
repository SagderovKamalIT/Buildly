/* global __dirname */
const { Buffer } = require("node:buffer");
const { readFile } = require("node:fs/promises");
const { resolve } = require("node:path");
const { parseEnv } = require("node:util");

const envPath = resolve(__dirname, "../../api/.env");
const loopback = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

function json(response, status, payload) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  }).end(JSON.stringify(payload));
}

async function assistantProxy(request, response, settingsPath = envPath) {
  const { host, origin } = request.headers;
  if (!loopback.has(request.socket.remoteAddress) ||
      !/^(?:localhost|127\.0\.0\.1|\[::1\]):\d+$/.test(host ?? "") ||
      origin !== `http://${host}`) {
    return json(response, 403, { error: "Запрос доступен только из локального Buildly." });
  }
  if (request.method !== "POST") return json(response, 405, { error: "Допустим метод POST." });
  if (request.headers["content-type"]?.split(";")[0] !== "application/json") {
    return json(response, 415, { error: "Ожидается JSON." });
  }

  try {
    const file = await readFile(settingsPath, "utf8").catch(error => {
      if (error.code === "ENOENT") return "";
      throw error;
    });
    const settings = parseEnv(file);
    const code = settings.BUILDLY_ASSISTANT_CODE;
    const port = Number(settings.BUILDLY_API_PORT ?? 8787);
    if (!code || code.length < 24 || !Number.isInteger(port) || port < 1 || port > 65535) {
      return json(response, 503, { error: "Локальный сервер помощника ещё не настроен." });
    }
    const chunks = [];
    let length = 0;
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      length += chunk.length;
      if (length > 16 * 1024) {
        request.resume();
        return json(response, 413, { error: "Запрос слишком длинный." });
      }
      chunks.push(chunk);
    }
    const upstream = await fetch(`http://127.0.0.1:${port}/assistant`, {
      method: "POST",
      headers: { Authorization: `Bearer ${code}`, "Content-Type": "application/json" },
      body: Buffer.concat(chunks),
      redirect: "error",
      signal: AbortSignal.timeout(27_000),
    });
    return json(response, upstream.status, await upstream.json());
  } catch {
    return json(response, 502, { error: "Локальный сервер помощника недоступен." });
  }
}

module.exports = { assistantProxy };
