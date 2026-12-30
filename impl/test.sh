#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "--- [1/2] Node unit & API tests ---"
node --test "$DIR/test/unit.test.js"

echo "--- [2/2] Headless Chromium Playwright E2E (18 items + P1-P8) ---"
TMP_DIR="$(mktemp -d)"
E2E_PORT="${NEULOA_E2E_PORT:-18902}"
SERVER_PID=""

cleanup() {
  if [[ -n "$SERVER_PID" ]]; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

NEULOA_DATA_FILE="$TMP_DIR/workspace.json" node "$DIR/src/server.js" "$E2E_PORT" >"$TMP_DIR/server.log" 2>&1 &
SERVER_PID=$!

ready=0
for _ in $(seq 1 40); do
  if curl -sf "http://127.0.0.1:$E2E_PORT/api/state" >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 0.2
done

if (( ready == 0 )); then
  echo "FATAL: E2E server failed to start on port $E2E_PORT"
  cat "$TMP_DIR/server.log" || true
  exit 1
fi

python3 "$DIR/test/e2e_playwright.py" "http://127.0.0.1:$E2E_PORT"
