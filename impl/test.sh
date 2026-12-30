#!/bin/sh
set -eu
DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
echo "==> Running Node.js spec engine & API tests (@item-01-001..@item-01-011)..."
node --test "$DIR/tests/spec-engine-api.test.js"
echo "==> Running headless Chromium Playwright E2E tests (@item-01-006..@item-01-012 + P1..P6)..."
python3 "$DIR/tests/e2e-playwright.py"
