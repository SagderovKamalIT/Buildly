#!/usr/bin/env bash
set -euo pipefail

root=/srv/buildly
revision=e17d611
archive="/root/buildly-stage-$revision.tar.gz"
release="$root/releases/$revision"
runtime_env=/etc/buildly/progress.env
override=/etc/systemd/system/buildly-auth.service.d/20-buildly-progress.conf
host=buildly-online.ru

[[ $EUID -eq 0 ]] || { echo "Run on FirstVDS as root." >&2; exit 1; }
printf '%s  %s\n' ce0acb766fcb3d13c0309591c311689d3fb404437f63095d9dcb804707e1736e "$archive" | sha256sum -c
for unit in nginx buildly-auth buildly-assistant; do systemctl is-active --quiet "$unit"; done
mapfile -t configs < <(grep -El '^[[:space:]]*server_name[[:space:]]+buildly-online\.ru;' /etc/nginx/conf.d/*.conf)
mapfile -t databases < <(docker ps -q --filter label=com.docker.compose.project=buildly --filter label=com.docker.compose.service=postgres)
if (( ${#configs[@]} != 1 || ${#databases[@]} != 1 )); then
  echo "Expected one Buildly virtual host and one Buildly PostgreSQL container." >&2
  exit 1
fi
nginx_config="${configs[0]}"
database="${databases[0]}"
old_web='    root /srv/buildly/releases/941cf22/apps/client/dist;'
new_web="    root $release/apps/client/dist;"
if [[ $(grep -Fxc "$old_web" "$nginx_config") != 1 ]] && [[ $(grep -Fxc "$new_web" "$nginx_config") != 1 ]]; then
  echo "Unexpected HTTPS web root. Review the current Buildly virtual host." >&2
  exit 1
fi

group=$(id -gn buildly)
backup_root="$root/backups"
mkdir -p "$backup_root"
backup=$(mktemp -d "$backup_root/progress-$revision.XXXXXX")
chmod 0700 "$backup"
cp -p "$nginx_config" "$backup/nginx.conf"
docker exec "$database" pg_dump -U buildly -d buildly -Fc > "$backup/auth.dump"
docker exec -i "$database" pg_restore -l < "$backup/auth.dump" >/dev/null
echo "BUILDLY_AUTH_BACKUP_OK $backup"

nginx_changed=0
override_created=0
rollback() {
  local code=$?
  trap - EXIT
  if (( code != 0 )); then
    if (( nginx_changed )); then
      cp -p "$backup/nginx.conf" "$nginx_config" && nginx -t && systemctl reload nginx ||
        echo "Nginx recovery required: $backup/nginx.conf" >&2
    fi
    if (( override_created )); then
      rm -f -- "$override"
      systemctl daemon-reload && systemctl restart buildly-auth ||
        echo "Auth service recovery required." >&2
    fi
  fi
  exit "$code"
}
trap rollback EXIT

if [[ ! -d $release ]]; then
  staging=$(mktemp -d "$root/releases/.progress-$revision.XXXXXX")
  tar --no-same-owner -xzf "$archive" -C "$staging"
  chmod 0755 "$staging"
  mv -T "$staging" "$release"
fi
api="$release/apps/api"
cd "$api"
old_api=$(systemctl show -p WorkingDirectory --value buildly-auth)
if [[ ! -d node_modules/pg ]]; then
  if [[ $old_api == "$root/releases/"*/apps/api && -d $old_api/node_modules/pg ]] &&
      cmp -s package-lock.json "$old_api/package-lock.json"; then
    cp -a "$old_api/node_modules" .
  else
    /usr/local/bin/npm ci --omit=dev </dev/null
  fi
fi

/usr/local/bin/node --env-file="$root/.env" --input-type=module <<'JS'
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";

const migration = ".env.migrate";
const runtime = "/etc/buildly/progress.env";
const ownerPassword = process.env.BUILDLY_DB_PASSWORD;
if (!ownerPassword) throw new Error("Missing Buildly database owner credential.");
if (!existsSync(migration)) {
  const ownerUrl = new URL("postgresql://buildly@127.0.0.1:5432/buildly");
  ownerUrl.password = ownerPassword;
  const progressUrl = new URL(ownerUrl);
  progressUrl.pathname = "/buildly_progress";
  const login = existsSync(runtime) ? parseEnv(readFileSync(runtime, "utf8")).BUILDLY_PROGRESS_DATABASE_URL : "";
  const password = login ? decodeURIComponent(new URL(login).password) : randomBytes(32).toString("hex");
  writeFileSync(migration, [
    "DATABASE_URL=" + ownerUrl,
    "BUILDLY_PROGRESS_DATABASE_URL=" + progressUrl,
    "BUILDLY_PROGRESS_DB_PASSWORD=" + password,
    "",
  ].join("\n"), { flag: "wx", mode: 0o600 });
}
if (!existsSync(runtime)) {
  const settings = parseEnv(readFileSync(migration,"utf8"));
  const url = new URL(settings.BUILDLY_PROGRESS_DATABASE_URL);
  url.username = "buildly_progress_app";
  url.password = settings.BUILDLY_PROGRESS_DB_PASSWORD;
  writeFileSync(runtime, "BUILDLY_PROGRESS_DATABASE_URL=" + url + "\n", { flag: "wx", mode: 0o600 });
}
JS
chown root:"$group" "$runtime_env"
chmod 0640 "$runtime_env"
/usr/local/bin/npm run db:provision:progress </dev/null
docker exec "$database" pg_dump -U buildly -d buildly_progress -Fc > "$backup/progress.dump"
docker exec -i "$database" pg_restore -l < "$backup/progress.dump" >/dev/null
/usr/local/bin/npm run db:migrate:progress </dev/null

runuser -u buildly -- /usr/local/bin/node --env-file="$runtime_env" --input-type=module <<'JS'
import pg from "pg";
const client = new pg.Client({ connectionString: process.env.BUILDLY_PROGRESS_DATABASE_URL });
try {
  await client.connect();
  const { rows } = await client.query("SELECT current_database() AS database, current_user AS role");
  if (rows[0].database !== "buildly_progress" || rows[0].role !== "buildly_progress_app") {
    throw new Error("Unexpected progress database or role.");
  }
  await client.query("SELECT 1 FROM lesson_completions LIMIT 0");
  console.log("BUILDLY_PROGRESS_DB_OK");
} finally {
  await client.end();
}
JS

cat > "$backup/auth.next" <<UNIT
[Service]
WorkingDirectory=$api
ExecStart=
ExecStart=/usr/local/bin/node --env-file=/etc/buildly/auth.env --env-file=$runtime_env auth-server.ts
UNIT
if [[ ! -e $override ]]; then
  mkdir -p "$(dirname "$override")"
  override_created=1
  install -m 0644 "$backup/auth.next" "$override"
elif ! cmp -s "$backup/auth.next" "$override"; then
  echo "A different Buildly progress service override exists." >&2
  exit 1
fi
systemd-analyze verify buildly-auth.service
systemctl daemon-reload
[[ $(systemctl show -p WorkingDirectory --value buildly-auth) == "$api" ]]
systemctl restart buildly-auth

status() { curl --noproxy '*' -sS --max-time 8 -o /dev/null -w '%{http_code}' "$@"; }
for attempt in {1..5}; do
  [[ $(status http://127.0.0.1:8788/api/auth/progress 2>/dev/null) == 401 ]] && break
  sleep 1
done
[[ $(status http://127.0.0.1:8788/api/auth/progress) == 401 ]]
test -r "$release/apps/client/dist/profile.html"
if grep -Fxq "$old_web" "$nginx_config"; then
  awk -v old="$old_web" -v new="$new_web" '$0 == old { $0 = new } { print }' "$nginx_config" > "$backup/nginx.next"
  nginx_changed=1
  cat "$backup/nginx.next" > "$nginx_config"
  nginx -t
  systemctl reload nginx
fi
https=(--resolve "$host:443:127.0.0.1")
[[ $(status "${https[@]}" "https://$host/profile") == 200 ]]
[[ $(status "${https[@]}" "https://$host/api/auth/me") == 200 ]]
[[ $(status "${https[@]}" "https://$host/api/auth/progress") == 401 ]]
[[ $(status "${https[@]}" -H "Origin: https://$host" -H 'Content-Type: application/json' --data '{}' "https://$host/api/assistant") == 401 ]]
echo BUILDLY_PROGRESS_HTTPS_READY
