#!/usr/bin/env bash
set -euo pipefail

release="${1:?Pass the absolute Buildly release path}"
if [[ $EUID -ne 0 || ! $release =~ ^/srv/buildly/releases/[a-f0-9]+$ || ! -f $release/apps/api/auth-server.ts ]]; then
  echo "Run as root with a Buildly release containing the auth server." >&2
  exit 1
fi

if ! command -v certbot >/dev/null; then
  apt-get update </dev/null
  DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends certbot python3-certbot-nginx </dev/null
fi

if ! id buildly >/dev/null 2>&1; then
  useradd --system --shell /usr/sbin/nologin --no-create-home --user-group buildly
fi
group=$(id -gn buildly)
install -d -m 0750 -o root -g "$group" /etc/buildly
if [[ ! -e /etc/buildly/auth.env ]]; then
  node --env-file=/srv/buildly/.env --input-type=module <<'JS'
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

const password = process.env.BUILDLY_DB_APP_PASSWORD;
if (!password) throw new Error("Missing database app credential");
const config = [
  `DATABASE_URL=postgresql://buildly_app:${encodeURIComponent(password)}@127.0.0.1:5432/buildly`,
  "BUILDLY_AUTH_ORIGIN=https://buildly-online.ru",
  "BUILDLY_AUTH_PORT=8788",
  `BUILDLY_AUTH_OTP_SECRET=${randomBytes(32).toString("hex")}`,
  "BUILDLY_SMTP_HOST=postbox.cloud.yandex.net",
  "BUILDLY_SMTP_PORT=587",
  "BUILDLY_SMTP_FROM=",
  "BUILDLY_SMTP_USER=",
  "BUILDLY_SMTP_PASSWORD=",
  "",
];
writeFileSync("/etc/buildly/auth.env", config.join("\n"), { flag: "wx", mode: 0o640 });
JS
fi
chown root:"$group" /etc/buildly/auth.env
chmod 0640 /etc/buildly/auth.env

unit=/etc/systemd/system/buildly-auth.service
if [[ ! -e $unit ]]; then
  sed -e "s|^Group=.*|Group=$group|" \
    -e "s|^WorkingDirectory=.*|WorkingDirectory=$release/apps/api|" \
    -e 's|--env-file=.env|--env-file=/etc/buildly/auth.env|' \
    "$release/deploy/buildly-auth.service" | install -m 0644 /dev/stdin "$unit"
fi
systemd-analyze verify "$unit"
systemctl daemon-reload
runuser -u buildly -- test -r "$release/apps/api/auth-server.ts"
runuser -u buildly -- test -r /etc/buildly/auth.env
echo BUILDLY_AUTH_CONFIG_READY
