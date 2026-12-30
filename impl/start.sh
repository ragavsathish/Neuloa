#!/usr/bin/env bash
set -euo pipefail
PORT="${1:-8902}"
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$DIR/src/server.js" "$PORT"
