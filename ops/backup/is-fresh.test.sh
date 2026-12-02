#!/bin/sh
# Shows `is-fresh.sh` (the scheduled backup check, ADR 0014) passes a dump under 8 days old and
# fails one 8 days old or older, or none at all. Run in CI.
set -u

is_fresh="$(cd "$(dirname "$0")" && pwd)/is-fresh.sh"
now=1796169600 # 2026-12-02T00:00:00Z

fail() { echo "$1"; exit 1; }

sh "$is_fresh" '2026-11-24T00:00:01+00:00' "$now" > /dev/null \
  || fail 'Failed on a dump 7 days and 23:59:59 old, which is fresh.'
sh "$is_fresh" '2026-11-24T00:00:00+00:00' "$now" > /dev/null \
  && fail 'Passed on a dump exactly 8 days old.'
sh "$is_fresh" 'None' "$now" > /dev/null \
  && fail 'Passed with no dump in the bucket.'

echo 'is-fresh.sh: ok'
