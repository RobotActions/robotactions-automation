#!/usr/bin/env bash
# Run a compiled Espresso or XCUITest suite on the grid and wait for the result.
#
#   export GRID=https://<grid-host> TOKEN=<grid token>
#   run-native.sh android <serial[,serial]> app-debug.apk app-debug-androidTest.apk
#   run-native.sh ios     <udid[,udid]>     build/Build/Products
#   run-native.sh <android|ios> <ids>       bundle.zip
#
# RETRIES=0..10 sets the extra attempts for failed iOS tests (grid default: 1).
# Exit code: 0 all passed, 1 a test failed or nothing ran, 2 could not start or check the run.
set -euo pipefail
[ $# -ge 3 ] || { sed -n '2,11s/^# \{0,1\}//p' "$0" >&2; exit 2; }
: "${GRID:?set GRID to the grid address}" "${TOKEN:?set TOKEN to your grid token}"
platform=$1 devices=$2; shift 2
auth="Authorization: Bearer $TOKEN"

for f in "$@"; do [ -e "$f" ] || { echo "not found: $f" >&2; exit 2; }; done
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
if [ -d "$1" ]; then (cd "$1" && zip -qry "$tmp/bundle.zip" . -x '*.dSYM/*'); bundle=$tmp/bundle.zip
elif [ $# -ge 2 ]; then zip -qj "$tmp/bundle.zip" "$@"; bundle=$tmp/bundle.zip
else bundle=$1; fi

run=$(curl -sS --fail-with-body -X POST -H "$auth" -H "Content-Type: application/zip" \
  --data-binary @"$bundle" \
  "$GRID/native/runs?platform=$platform&devices=$devices${RETRIES:+&retries=$RETRIES}") || { echo "$run" >&2; exit 2; }
id=$(jq -r .runId <<<"$run"); echo "started $id"

while :; do
  run=$(curl -sS --fail-with-body -H "$auth" "$GRID/native/runs/$id") || { echo "$run" >&2; exit 2; }
  status=$(jq -r .status <<<"$run")
  [ "$status" = running ] || break
  sleep 5
done

jq -r '"\(.status): \(.result.passed // 0) passed, \(.result.failed // 0) failed", (.result.message // empty), (.result.tests[]? | "  \(.status)  \(.name)  \(.device)  \(.durationMs)ms")' <<<"$run"
[ "$status" = passed ]
