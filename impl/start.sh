#!/bin/sh
set -eu
PORT="${1:?usage: start.sh PORT}"
DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
exec node "$DIR/src/server.js" "$PORT"
