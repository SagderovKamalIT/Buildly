#!/usr/bin/env bash
set -euo pipefail

rev=941cf22
release="/srv/buildly/releases/$rev"
archive="/root/buildly-stage-$rev.tar.gz"
env_file=/etc/buildly/assistant.env
unit=/etc/systemd/system/buildly-assistant.service
host=buildly-online.ru

[[ $EUID -eq 0 ]] || { echo "Run on FirstVDS as root." >&2; exit 1; }
printf '%s  %s\n' '3aa6796b182bb9feb7e777904ca9093e0a9003ebaf821e1a1f0906a56341469a' "$archive" | sha256sum -c
runuser -u buildly -- test -r "$env_file"
systemctl is-active --quiet buildly-auth
systemctl is-active --quiet nginx
curl -fsS --max-time 5 http://127.0.0.1:8788/api/auth/me >/dev/null

candidate="$env_file"
if [[ ${1:-} == --replace-key ]]; then
  IFS= read -r -s -p 'New ZvenoAI API key: ' key </dev/tty
  printf '\n'
  if [[ ! $key =~ ^sk-[A-Za-z0-9_-]+$ ]]; then
    echo "Unexpected API key format." >&2
    exit 1
  fi
  candidate=$(mktemp /etc/buildly/.assistant-key.XXXXXX)
  trap 'rm -f -- "$candidate"' EXIT
  sed '/^[[:space:]]*ZVENOAI_API_KEY[[:space:]]*=/d' "$env_file" > "$candidate"
  printf 'ZVENOAI_API_KEY=%s\n' "$key" >> "$candidate"
  unset key
  chown --reference="$env_file" "$candidate"
  chmod 0640 "$candidate"
fi

runuser -u buildly -- /usr/local/bin/node --env-file="$candidate" --input-type=module <<'JS'
const { BUILDLY_ASSISTANT_PROVIDER, BUILDLY_ASSISTANT_REQUIRE_SESSION, BUILDLY_WEB_ORIGIN, BUILDLY_API_PORT, ZVENOAI_API_KEY } = process.env;
if (BUILDLY_ASSISTANT_PROVIDER !== "zveno" || !ZVENOAI_API_KEY ||
    BUILDLY_ASSISTANT_REQUIRE_SESSION !== "1" || BUILDLY_WEB_ORIGIN !== "https://buildly-online.ru" ||
    BUILDLY_API_PORT !== "8787") {
  console.error("Unexpected assistant environment settings.");
  process.exit(1);
}
try {
  const response = await fetch("https://api.zveno.ai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + ZVENOAI_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "openrouter/free",
      messages: [{ role: "user", content: "Explain JavaScript let in one sentence in Russian." }],
      max_tokens: 800,
      stream: false,
      reasoning: { enabled: false },
    }),
    redirect: "error",
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) throw new Error("HTTP_" + response.status);
  const result = await response.json();
  const choice = result?.choices?.[0];
  const answer = choice?.message?.content;
  if (result?.error || typeof answer !== "string" || !answer.trim()) {
    const finish = ["stop", "length", "content_filter", "tool_calls", "error"].includes(choice?.finish_reason)
      ? choice.finish_reason : "unknown";
    const cause = result?.error ? "RESPONSE_ERROR" : "EMPTY_CONTENT";
    console.error(`ZVENO_FREE_FAILED HTTP_${response.status} ${cause} finish=${finish}`);
    process.exit(1);
  }
  console.log("ZVENO_FREE_OK");
} catch (error) {
  console.error("ZVENO_FREE_FAILED " + (error.cause?.code || error.message));
  process.exitCode = 1;
}
JS

if [[ $candidate != "$env_file" ]]; then
  mv -fT -- "$candidate" "$env_file"
  trap - EXIT
  echo ZVENO_KEY_UPDATED
fi

workspace=$(mktemp -d /srv/buildly/.assistant-rollout.XXXXXX)
nginx_changed=0
unit_created=0
cleanup() {
  local status=$?
  trap - EXIT
  if (( status != 0 )); then
    if (( nginx_changed )); then
      if ! cp -p "$workspace/nginx.original" "$nginx_config" || ! nginx -t || ! systemctl reload nginx; then
        echo "Restore Nginx from $workspace/nginx.original" >&2
        exit "$status"
      fi
    fi
    if (( unit_created )); then
      systemctl disable --now buildly-assistant.service || true
      rm -f -- "$unit"
      systemctl daemon-reload || true
    fi
  fi
  rm -f -- "$workspace/nginx.original" "$workspace/nginx.next" "$workspace/buildly-assistant.service"
  if ! rmdir -- "$workspace"; then
    echo "Temporary rollout files remain in $workspace" >&2
  fi
  exit "$status"
}
trap cleanup EXIT

if [[ ! -e $release ]]; then
  mkdir "$workspace/release"
  tar --no-same-owner -xzf "$archive" -C "$workspace/release"
  test -f "$workspace/release/apps/client/dist/assistant.html"
  mv -T "$workspace/release" "$release"
fi
chmod 0755 "$release"
runuser -u buildly -- test -r "$release/apps/api/assistant.ts"
test -f "$release/apps/client/dist/assistant.html"

mapfile -t configs < <(grep -El '^[[:space:]]*server_name[[:space:]]+buildly-online\.ru;' /etc/nginx/conf.d/*.conf)
if (( ${#configs[@]} != 1 )); then
  echo "Expected exactly one Buildly virtual host in /etc/nginx/conf.d." >&2
  exit 1
fi
nginx_config="${configs[0]}"
cp -p "$nginx_config" "$workspace/nginx.original"

if ! grep -Fxq "    root $release/apps/client/dist;" "$nginx_config"; then
  if [[ $(grep -Fxc '    root /srv/buildly/releases/c933a2d/apps/client/dist;' "$nginx_config") != 1 ||
        $(grep -Fxc '    location /api/ {' "$nginx_config") != 1 ]]; then
    echo "Unexpected Buildly Nginx configuration. Review before switching the web root." >&2
    exit 1
  fi
  if grep -Fq 'location = /api/assistant' "$nginx_config"; then
    echo "Assistant route already exists. Review the current Nginx configuration." >&2
    exit 1
  fi
  awk -v release="$release" '
    $0 == "    root /srv/buildly/releases/c933a2d/apps/client/dist;" {
      $0 = "    root " release "/apps/client/dist;"
    }
    $0 == "    location /api/ {" {
      print "    location = /api/assistant {"
      print "        proxy_pass http://127.0.0.1:8787/assistant;"
      print "        proxy_set_header Host $host;"
      print "    }"
      print ""
    }
    { print }
  ' "$nginx_config" > "$workspace/nginx.next"
fi

sed "s|^WorkingDirectory=.*|WorkingDirectory=$release|"   "$release/deploy/buildly-assistant.service" > "$workspace/buildly-assistant.service"
if [[ ! -e $unit ]]; then
  unit_created=1
  install -m 0644 "$workspace/buildly-assistant.service" "$unit"
elif ! cmp -s "$workspace/buildly-assistant.service" "$unit"; then
  echo "An assistant service with a different configuration already exists." >&2
  exit 1
fi
systemd-analyze verify "$unit"
systemctl daemon-reload
systemctl enable --now buildly-assistant.service
if [[ $candidate != "$env_file" ]] && (( ! unit_created )); then
  systemctl restart buildly-assistant.service
fi

status() {
  curl -sS --max-time 8 -o /dev/null -w '%{http_code}' "$@"
}
post=(-X POST -H "Origin: https://$host" -H 'Content-Type: application/json' --data '{}')
for attempt in {1..5}; do
  [[ $(status "${post[@]}" http://127.0.0.1:8787/assistant 2>/dev/null) == 401 ]] && break
  sleep 1
done
[[ $(status "${post[@]}" http://127.0.0.1:8787/assistant) == 401 ]]

if [[ -f $workspace/nginx.next ]]; then
  nginx_changed=1
  cat "$workspace/nginx.next" > "$nginx_config"
  nginx -t
  systemctl reload nginx
fi
https=(--noproxy '*' --resolve "$host:443:127.0.0.1")
[[ $(status "${https[@]}" "https://$host/assistant") == 200 ]]
[[ $(status "${https[@]}" "https://$host/api/auth/me") == 200 ]]
[[ $(status "${https[@]}" "${post[@]}" "https://$host/api/assistant") == 401 ]]
echo BUILDLY_ASSISTANT_HTTPS_READY
