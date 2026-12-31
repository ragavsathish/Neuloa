#!/usr/bin/env bash
set -euo pipefail
PORT="${1:-8902}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$SCRIPT_DIR/src/server.js" "$PORT"
