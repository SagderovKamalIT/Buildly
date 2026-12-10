#!/usr/bin/env bash
set -euo pipefail

release="${1:?Pass the absolute Buildly release path}"
if [[ $EUID -ne 0 || $release != /srv/buildly/releases/* || ! -f $release/apps/api/package-lock.json ]]; then
  echo "Run as root with a Buildly release containing the API lockfile." >&2
  exit 1
fi

if ! command -v node >/dev/null; then
  case "$(uname -m)" in
    x86_64) arch=x64; hash=e18f625c59096773a08eabc889e41a9b44a265478ca3ad36441b66f8216dde17 ;;
    aarch64) arch=arm64; hash=1d72b6c0f94bed300f455af7a57c373b1b899cf6768c51176b336a200db5de31 ;;
    *) echo "Unsupported Node.js CPU architecture." >&2; exit 1 ;;
  esac
  version=v24.24.0
  bundle="node-$version-linux-$arch.tar.xz"
  work=$(mktemp -d)
  trap 'rm -f -- "$work/$bundle"; rmdir -- "$work"' EXIT
  curl -fsSL --retry 2 --max-time 120 "https://nodejs.org/dist/$version/$bundle" -o "$work/$bundle"
  printf '%s  %s\n' "$hash" "$work/$bundle" | sha256sum -c
  node_dir="/opt/buildly-node/$version"
  install -d -m 755 "$node_dir"
  tar --no-same-owner -xJf "$work/$bundle" --strip-components=1 -C "$node_dir"
  for command in node npm npx; do
    if [[ ! -e /usr/local/bin/$command && ! -L /usr/local/bin/$command ]]; then
      ln -s "$node_dir/bin/$command" "/usr/local/bin/$command"
    fi
  done
fi
node -e 'if (process.versions.node.split(".")[0] !== "24") throw new Error("Buildly expects Node.js 24 LTS");'
node --version

if ! command -v caddy >/dev/null; then
  apt-get update </dev/null
  DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends caddy </dev/null
fi
caddy version

cd "$release/apps/api"
if [[ ! -e .env.migrate ]]; then
  node --env-file=/srv/buildly/.env --input-type=module <<'JS'
import { writeFileSync } from "node:fs";
const password = process.env.BUILDLY_DB_PASSWORD;
if (!password) throw new Error("Missing database owner credential in /srv/buildly/.env");
const url = `postgresql://buildly:${encodeURIComponent(password)}@127.0.0.1:5432/buildly`;
writeFileSync(".env.migrate", `DATABASE_URL=${url}\n`, { flag: "wx", mode: 0o600 });
JS
fi
npm ci --omit=dev </dev/null
npm run db:migrate </dev/null
echo BUILDLY_RUNTIME_READY
