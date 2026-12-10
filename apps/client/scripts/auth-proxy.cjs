const { request: httpRequest } = require("node:http");

const routes = new Set(["me", "request-code", "verify-code", "logout", "yandex/start", "yandex/callback", "progress"].map(action => `/api/auth/${action}`));

function authProxy(request, response, port = 8788) {
  if (!routes.has(request.url?.split("?")[0])) return false;
  const host = request.headers.host ?? "";
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:[0-9]+)?$/u.test(host) ||
      !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(request.socket.remoteAddress)) {
    response.writeHead(403, { "Cache-Control": "no-store" }).end();
    return true;
  }

  const headers = {};
  for (const name of ["content-type", "content-length", "origin", "cookie"]) {
    if (request.headers[name] !== undefined) headers[name] = request.headers[name];
  }

  const upstream = httpRequest({
    hostname: "127.0.0.1", port, path: request.url, method: request.method, headers, timeout: 20_000,
  }, result => {
    const reply = { "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8" };
    if (result.headers["set-cookie"]) reply["Set-Cookie"] = result.headers["set-cookie"];
    if (result.headers.location) reply.Location = result.headers.location;
    if (result.headers["referrer-policy"]) reply["Referrer-Policy"] = result.headers["referrer-policy"];
    response.writeHead(result.statusCode, reply);
    result.on("error", () => response.destroy());
    result.pipe(response);
  });
  upstream.on("timeout", () => upstream.destroy(new Error("Auth timeout")));
  upstream.on("error", () => {
    if (response.destroyed) return;
    if (response.headersSent) return response.destroy();
    response.writeHead(503, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    response.end(JSON.stringify({ error: "Вход временно недоступен." }));
  });
  response.on("close", () => upstream.destroy());
  request.pipe(upstream);
  return true;
}

module.exports = { authProxy };
