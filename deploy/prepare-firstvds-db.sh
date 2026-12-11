#!/usr/bin/env bash
set -euo pipefail
umask 077

release="${1:?Pass the absolute Buildly release path}"
if [[ $EUID -ne 0 || $release != /srv/buildly/releases/* || ! -f $release/compose.yaml ]]; then
  echo "Run as root with a Buildly release containing compose.yaml." >&2
  exit 1
fi

if ! command -v docker >/dev/null; then
  apt-get update </dev/null
  DEBIAN_FRONTEND=noninteractive apt-get install -y docker.io docker-compose-v2 </dev/null
fi
docker compose version
systemctl start docker

env_file=/srv/buildly/.env
if [[ ! -e $env_file ]]; then
  if docker volume inspect buildly_buildly_postgres >/dev/null 2>&1; then
    echo "PostgreSQL volume already exists. Restore its original credentials first." >&2
    exit 1
  fi
  owner_password=$(openssl rand -hex 32)
  app_password=$(openssl rand -hex 32)
  (
    set -o noclobber
    printf 'BUILDLY_DB_PASSWORD=%s\nBUILDLY_DB_APP_PASSWORD=%s\n' "$owner_password" "$app_password" > "$env_file"
  )
fi
chmod 600 "$env_file"

compose=(docker compose --project-name buildly --env-file "$env_file" --file "$release/compose.yaml")
"${compose[@]}" config --quiet
"${compose[@]}" up -d --wait postgres </dev/null
"${compose[@]}" exec -T postgres pg_isready -U buildly -d buildly </dev/null
printf 'Node.js: '
if command -v node >/dev/null; then node --version; else echo 'not installed'; fi
printf 'Caddy: '
if command -v caddy >/dev/null; then caddy version; else echo 'not installed'; fi
echo BUILDLY_POSTGRES_READY
