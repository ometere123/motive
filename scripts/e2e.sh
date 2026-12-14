#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if curl -fsS --max-time 1 http://127.0.0.1:4174/ >/dev/null 2>&1; then echo 'port 4174 occupied' >&2; exit 1; fi
./node_modules/.bin/vite --host 127.0.0.1 --port 4174 > /tmp/motive-e2e-vite.log 2>&1 & server=$!
trap 'kill "$server" 2>/dev/null || true; wait "$server" 2>/dev/null || true' EXIT
for i in $(seq 1 50); do if curl -fsS --max-time 1 http://127.0.0.1:4174/ >/dev/null 2>&1; then break; fi; sleep .1; done
node scripts/e2e.mjs
