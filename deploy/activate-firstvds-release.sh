#!/usr/bin/env bash
set -euo pipefail
umask 022

revision=$1
checksum=$2
expected_lessons=$3
[[ $EUID -eq 0 && $revision =~ ^[0-9a-f]{7,40}$ && $checksum =~ ^[0-9a-f]{64}$ && $expected_lessons =~ ^[0-9]+$ ]]
root=/srv/buildly
host=buildly-online.ru
archive="/root/buildly-stage-$revision.tar.gz"
release="$root/releases/$revision"
api="$release/apps/api"
web="$release/apps/client/dist"
auth_env=/etc/buildly/auth.env
progress_env=/etc/buildly/progress.env
assistant_env=/etc/buildly/assistant.env

exec 9>"$root/.release.lock"
flock -n 9
printf '%s  %s\n' "$checksum" "$archive" | sha256sum -c
for unit in nginx buildly-auth buildly-assistant; do systemctl is-active --quiet "$unit"; done
for env_file in "$auth_env" "$progress_env" "$assistant_env" "$root/.env"; do test -r "$env_file"; done
mapfile -t configs < <(grep -El '^[[:space:]]*server_name[[:space:]]+buildly-online\.ru;' /etc/nginx/conf.d/*.conf)
mapfile -t databases < <(docker ps -q --filter label=com.docker.compose.project=buildly --filter label=com.docker.compose.service=postgres)
[[ ${#configs[@]} == 1 && ${#databases[@]} == 1 ]]
config=${configs[0]}
database=${databases[0]}
mapfile -t roots < <(grep -E '^    root /srv/buildly/(releases/[0-9a-f]+/apps/client/dist|web-releases/[0-9a-f]+/dist);$' "$config")
[[ ${#roots[@]} == 1 ]] || { echo 'Unexpected Buildly HTTPS web root.' >&2; exit 1; }
old_web=${roots[0]}
new_web="    root $web;"
old_api=$(systemctl show -p WorkingDirectory --value buildly-auth)

install -d -m 0755 "$root/releases"
mkdir -p "$root/backups"
backup=$(mktemp -d "$root/backups/release-$revision.XXXXXX")
cp -p "$config" "$backup/nginx.conf"
changed_services=()
changed_files=()
nginx_changed=0
staging=
finish() {
  local code=$?
  trap - EXIT
  if (( code != 0 )); then
    local index service file
    for index in "${!changed_files[@]}"; do
      service=${changed_services[index]}
      file=${changed_files[index]}
      if [[ -f $backup/$service.original ]]; then
        cp -p "$backup/$service.original" "$file" || echo "Restore $file from $backup" >&2
      else
        rm -f -- "$file"
      fi
    done
    if (( ${#changed_services[@]} )); then
      systemctl daemon-reload && systemctl restart "${changed_services[@]}" ||
        echo "Service recovery required. See $backup." >&2
    fi
    if (( nginx_changed )); then
      cp -p "$backup/nginx.conf" "$config" && nginx -t && systemctl reload nginx ||
        echo "Nginx recovery required. See $backup." >&2
    fi
  fi
  if [[ -n $staging && -d $staging ]]; then rm -rf -- "$staging"; fi
  exit "$code"
}
trap finish EXIT

if [[ ! -d $release ]]; then
  staging=$(mktemp -d "$root/releases/.release-$revision.XXXXXX")
  tar --no-same-owner --no-same-permissions -xzf "$archive" -C "$staging"
  printf '%s\n' "$checksum" > "$staging/.archive-sha256"
  chmod 0755 "$staging"
  mv -T -- "$staging" "$release"
fi
[[ $(cat "$release/.archive-sha256") == "$checksum" ]]
lesson_count=$(find "$web/lesson" -maxdepth 1 -type f -name '*.html' ! -name '[[]id].html' | wc -l)
audio_count=$(find "$web/audio-lesson" -maxdepth 1 -type f -name '*.html' ! -name '[[]id].html' | wc -l)
[[ $lesson_count == "$expected_lessons" && $audio_count == 9 ]]
test -r "$web/profile.html"
/usr/local/bin/node --check "$release/deploy/check-firstvds-release.mjs"

cd "$api"
if [[ ! -d node_modules/pg ]]; then
  if [[ $old_api == "$root/releases/"*/apps/api && -d $old_api/node_modules/pg ]] &&
      cmp -s package-lock.json "$old_api/package-lock.json"; then
    cp -a "$old_api/node_modules" .
  else
    /usr/local/bin/npm ci --omit=dev </dev/null
  fi
fi

for db in buildly buildly_progress; do
  docker exec "$database" pg_dump -U buildly -d "$db" -Fc > "$backup/$db.dump"
  docker exec -i "$database" pg_restore -l < "$backup/$db.dump" >/dev/null
done
echo "BUILDLY_DATABASE_BACKUPS_OK $backup"

cat > "$backup/auth.next" <<UNIT
[Service]
WorkingDirectory=$api
ExecStart=
ExecStart=/usr/local/bin/node --env-file=$auth_env --env-file=$progress_env auth-server.ts
UNIT
cat > "$backup/assistant.next" <<UNIT
[Service]
WorkingDirectory=$release
ExecStart=
ExecStart=/usr/local/bin/node --env-file=$assistant_env apps/api/assistant.ts
UNIT

update_override() {
  local service=$1 file=$2 candidate=$3
  if cmp -s "$candidate" "$file"; then return; fi
  mkdir -p "$(dirname "$file")"
  if [[ -e $file ]]; then cp -p "$file" "$backup/$service.original"; fi
  changed_services+=("$service")
  changed_files+=("$file")
  install -m 0644 "$candidate" "$file"
}
update_override buildly-auth /etc/systemd/system/buildly-auth.service.d/20-buildly-progress.conf "$backup/auth.next"
update_override buildly-assistant /etc/systemd/system/buildly-assistant.service.d/20-buildly-release.conf "$backup/assistant.next"
systemd-analyze verify buildly-auth.service buildly-assistant.service
systemctl daemon-reload
[[ $(systemctl show -p WorkingDirectory --value buildly-auth) == "$api" ]]
[[ $(systemctl show -p WorkingDirectory --value buildly-assistant) == "$release" ]]
if (( ${#changed_services[@]} )); then systemctl restart "${changed_services[@]}"; fi

if [[ $old_web != "$new_web" ]]; then
  awk -v old="$old_web" -v new="$new_web" '$0 == old { $0 = new } { print }' "$config" > "$backup/nginx.next"
  nginx_changed=1
  cat "$backup/nginx.next" > "$config"
  nginx -t
  systemctl reload nginx
fi

https() { curl --noproxy '*' -sS --max-time 8 --resolve "$host:443:127.0.0.1" "$@"; }
status() { https -o /dev/null -w '%{http_code}' "$@"; }
assistant_post=(-H "Origin: https://$host" -H 'Content-Type: application/json' --data '{}')
for attempt in {1..8}; do
  [[ $(status "https://$host/api/auth/progress") == 401 &&
     $(status "${assistant_post[@]}" "https://$host/api/assistant") == 401 ]] && break
  sleep 1
done
[[ $(status "https://$host/api/auth/progress") == 401 ]]
[[ $(status "${assistant_post[@]}" "https://$host/api/assistant") == 401 ]]
for path in lessons profile lesson/javascript-reduce audio-lesson/variables; do
  https -f "https://$host/$path" -o "$backup/page.served"
  cmp -s "$web/$path.html" "$backup/page.served"
done
/usr/local/bin/node --env-file="$root/.env" "$release/deploy/check-firstvds-release.mjs" "$release"
echo "BUILDLY_FULL_RELEASE_READY revision=$revision lessons=$lesson_count audio_lessons=$audio_count"
