#!/usr/bin/env bash
set -euo pipefail

repo=$(git rev-parse --show-toplevel)
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
git -C "$repo" archive HEAD:website | tar -xf - -C "$stage"
cd "$stage"

# Keep the shipped application's source and its configuration in Git untouched.
mv next.config.mjs project.next.config.mjs
cat > next.config.mjs <<'NEXT_CONFIG'
import config from './project.next.config.mjs'

export default {
  ...config,
  output: 'standalone',
  serverExternalPackages: [...new Set([...(config.serverExternalPackages ?? []), 'mysql2'])],
}
NEXT_CONFIG

export NEXT_TELEMETRY_DISABLED=1
pnpm install --frozen-lockfile
pnpm exec next build --experimental-build-mode compile

app="$stage/.next/standalone"
test -s "$app/server.js"
cp -a public "$app/"
cp -a .next/static "$app/.next/"
test -z "$(find "$app" -name '.env*' -print -quit)"

# Exercise the actual packaged application with an isolated local MySQL service.
NODE_ENV=production HOSTNAME=127.0.0.1 PORT=3000 node "$app/server.js" > "$stage/next.log" 2>&1 &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true; rm -rf -- "$stage"' EXIT
ready=false
for i in $(seq 1 25); do
  if curl -fsS --max-time 4 http://127.0.0.1:3000/ -o "$stage/home.html"; then
    ready=true
    break
  fi
  if ! kill -0 "$server_pid" 2>/dev/null; then break; fi
  sleep 1
done
if [[ "$ready" != true ]]; then
  cat "$stage/next.log" >&2
  exit 1
fi
grep -Fq 'Explore' "$stage/home.html"
curl -fsS --max-time 8 'http://127.0.0.1:3000/dashboard?year=2012' -o "$stage/dashboard.html"
grep -Fq 'Insights Dashboard' "$stage/dashboard.html"
grep -Fq '2012' "$stage/dashboard.html"
curl -fsS --max-time 8 'http://127.0.0.1:3000/data-management' -o "$stage/management.html"
grep -Fq 'Import CSV' "$stage/management.html"
grep -Fq 'CI fixture lipstick' "$stage/management.html"

python3 "$repo/.github/scripts/vanity_release.py" --package "$app" "$repo/artifact/site.tar.gz"
