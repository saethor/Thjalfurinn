#!/bin/bash
# The weekly backup (ADR 0014), run by the `backup` cron on Railway in Amsterdam: dumps the
# database over Railway's private network, encrypts the dump for the owner's `age` key (only the
# public key is here) and uploads it to the private backups bucket in R2's EU jurisdiction. The
# bucket's lifecycle rule deletes dumps after 8 weeks. Nothing is kept in the container.
set -euo pipefail

for name in DATABASE_URL BACKUP_AGE_PUBLIC_KEY R2_ACCOUNT_ID BACKUP_R2_BUCKET \
  BACKUP_R2_ACCESS_KEY_ID BACKUP_R2_SECRET_ACCESS_KEY; do
  if [ -z "${!name:-}" ]; then
    echo "$name is not set (see .env.example)." >&2
    exit 1
  fi
done

# R2's EU jurisdiction endpoint. Only ops/backup/round-trip.test.sh points it elsewhere.
endpoint="${BACKUP_S3_ENDPOINT:-https://$R2_ACCOUNT_ID.eu.r2.cloudflarestorage.com}"
key="thjalfurinn-$(date -u +%Y-%m-%dT%H%M%SZ).dump.age"
encrypted=$(mktemp)
trap 'rm -f "$encrypted"' EXIT

# Custom format, so a restore can pick what to bring back. No owners or grants: a restore goes
# into whichever database and role the owner has at hand.
pg_dump --format=custom --no-owner --no-privileges --dbname="$DATABASE_URL" \
  | age --encrypt --recipient "$BACKUP_AGE_PUBLIC_KEY" > "$encrypted"

curl --fail-with-body --silent --show-error \
  --aws-sigv4 'aws:amz:auto:s3' -u "$BACKUP_R2_ACCESS_KEY_ID:$BACKUP_R2_SECRET_ACCESS_KEY" \
  --upload-file "$encrypted" "$endpoint/$BACKUP_R2_BUCKET/$key"

echo "uploaded $key ($(wc -c < "$encrypted" | tr -d ' ') bytes)"
