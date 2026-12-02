#!/bin/sh
# Usage: is-fresh.sh <newest dump's LastModified, or None> [now, in Unix seconds]
# Exits 0 when the newest backup is under 8 days old (ADR 0014), 1 otherwise. `check-fresh.sh`
# gives it the bucket's newest LastModified (ISO 8601, UTC); `now` is for its test.
set -eu

newest="$1"
now="${2:-$(date -u +%s)}"
max_age=$((8 * 24 * 60 * 60))

if [ "$newest" = 'None' ] || [ -z "$newest" ]; then
  echo 'No backup in the bucket.'
  exit 1
fi

# The first 19 characters (YYYY-MM-DDTHH:MM:SS) in UTC: GNU date on CI, BSD date on a Mac.
stamp=$(printf '%s' "$newest" | cut -c1-19)
newest_at=$(date -u -d "$stamp" +%s 2>/dev/null || date -u -j -f '%Y-%m-%dT%H:%M:%S' "$stamp" +%s)
age=$((now - newest_at))

if [ "$age" -ge "$max_age" ]; then
  echo "The newest backup is from $newest, 8 days old or more: the backup cron has stopped."
  exit 1
fi
echo "The newest backup is from $newest."
