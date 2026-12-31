#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "--- [1/2] Running Node unit & API suite (24 items across Slices 01–03) ---"
node --test "$SCRIPT_DIR/test/unit-api.test.mjs"

echo "--- [2/2] Running headless Chromium Playwright E2E (24 items + P1–P8 + UX2-01–UX2-12) ---"
python3 "$SCRIPT_DIR/test/e2e.py"
