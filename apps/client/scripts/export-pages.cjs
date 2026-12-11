const { spawnSync } = require("node:child_process");
const { copyFileSync, mkdirSync, readdirSync } = require("node:fs");
const { dirname, join, relative } = require("node:path");

const output = "dist/pages";
const result = spawnSync(process.execPath, [
  require.resolve("expo/bin/cli"), "export", "--platform", "web", "--output-dir", output, "--max-workers", "1",
], {
  env: { ...process.env, BUILDLY_PAGES: "1", EXPO_NO_DOTENV: "1", EXPO_PUBLIC_BUILDLY_STATIC_DEMO: "1" },
  stdio: "inherit",
});

if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

for (const file of readdirSync(output, { recursive: true, withFileTypes: true })) {
  if (!file.isFile() || !file.name.endsWith(".html")) continue;
  const source = join(file.parentPath, file.name);
  const route = relative(output, source).slice(0, -5);
  if (route === "index" || route === "404" || route.startsWith("+") || route.startsWith("_") || route.includes("[")) continue;
  const target = join(output, route, "index.html");
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(source, target);
}
copyFileSync(join(output, "+not-found.html"), join(output, "404.html"));
