const { getDefaultConfig } = require("expo/metro-config");
const { authProxy } = require("./scripts/auth-proxy.cjs");
const { assistantProxy } = require("./scripts/assistant-proxy.cjs");

const config = getDefaultConfig(__dirname);
const enhanceMiddleware = config.server.enhanceMiddleware;

config.server.enhanceMiddleware = (middleware, server) => {
  const next = enhanceMiddleware?.(middleware, server) ?? middleware;
  return (request, response, done) => {
    if (request.url === "/api/assistant") {
      void assistantProxy(request, response);
      return;
    }
    if (authProxy(request, response)) return;
    return next(request, response, done);
  };
};

module.exports = config;
