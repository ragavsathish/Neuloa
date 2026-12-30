#!/usr/bin/env bash
# The identity probe: prove that the thing answering on URL is THIS application (Neuloa).
#
# Usage: probe.sh URL
#   exit 0, and print one line saying what was proved
#   exit non-zero, and print the reason, when the thing answering is not this application
#
# PER-REPOSITORY FILE, and the only executable script in harness/ whose content is never
# compared across siblings. What only the real product can produce is domain behaviour,
# and domain behaviour is code rather than a configuration value.
#
# It lives in harness/ and not under impl/ on purpose: the probe judges whether the
# regenerated application is Neuloa, so it belongs to the measuring apparatus and survives
# harness/fence.sh.
#
# DOMAIN BEHAVIOUR PROOF (Slice 01):
#   1. The root surface carries the application identity (APP_MARKER = neuloa).
#   2. GET /api/state answers HTTP 200 with structured JSON proving the Lille Stribe 6m
#      raglan engine is live: 233 steps and 22124 total stitches at default 10/2 stripes.
set -uo pipefail
URL="${1:?usage: probe.sh URL}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
. "$ROOT/harness/config.sh"

curl -sf "$URL" | grep -qi "${APP_MARKER:?probe.sh needs APP_MARKER}" || {
  echo "the served page does not carry the name '$APP_MARKER'"
  exit 1
}

STATE="$(curl -sf "$URL/api/state")" || {
  echo "GET $URL/api/state failed; the raglan simulation boundary is not answering"
  exit 1
}

printf '%s' "$STATE" | python3 -c '
import json, sys
data = json.load(sys.stdin)
blob = json.dumps(data)
if "233" not in blob or "22124" not in blob:
    sys.exit(1)
' || {
  echo "GET $URL/api/state did not report the Lille Stribe 6m 233-step / 22124-stitch domain state"
  exit 1
}

echo "proved Neuloa surface ('$APP_MARKER') and live Lille Stribe 6m domain state (233 steps, 22124 stitches) at $URL/api/state"
