#!/bin/sh
# Usage: restore.sh <dump key, or latest> <database URL as pg_restore sees it>
#
# Brings a backup (ADR 0014) back into a Postgres: downloads the dump from the backups bucket,
# decrypts it with the owner's `age` private key and pipes it into pg_restore. Steps and examples
# are in docs/operations/backups.md. Needs the AWS CLI and age.
#
# Environment:
#   R2_ACCOUNT_ID, BACKUP_R2_BUCKET
#   BACKUP_READ_R2_ACCESS_KEY_ID, BACKUP_READ_R2_SECRET_ACCESS_KEY: a token that may read the
#     bucket (the freshness check's read-only one will do)
#   AGE_IDENTITY: path of a file holding the private key (keep it off disk afterwards)
#   PG_RESTORE: the pg_restore to run, default `pg_restore`. pg_restore must be Postgres 18; for
#     the local Docker Postgres use `docker compose exec -T postgres pg_restore`.
set -eu

if [ "$#" -ne 2 ]; then
  echo 'Usage: restore.sh <dump key, or latest> <database URL>'
  exit 1
fi
wanted="$1"
target="$2"

for name in R2_ACCOUNT_ID BACKUP_R2_BUCKET BACKUP_READ_R2_ACCESS_KEY_ID BACKUP_READ_R2_SECRET_ACCESS_KEY AGE_IDENTITY; do
  eval "value=\${$name:-}"
  # shellcheck disable=SC2154 # set by the eval
  if [ -z "$value" ]; then
    echo "$name is not set."
    exit 1
  fi
done

export AWS_ACCESS_KEY_ID="$BACKUP_READ_R2_ACCESS_KEY_ID"
export AWS_SECRET_ACCESS_KEY="$BACKUP_READ_R2_SECRET_ACCESS_KEY"
export AWS_REQUEST_CHECKSUM_CALCULATION=when_required AWS_RESPONSE_CHECKSUM_VALIDATION=when_required
endpoint="${BACKUP_S3_ENDPOINT:-https://$R2_ACCOUNT_ID.eu.r2.cloudflarestorage.com}"
s3api() { aws s3api --endpoint-url "$endpoint" --region auto "$@"; }

key="$wanted"
if [ "$wanted" = 'latest' ]; then
  key=$(s3api list-objects-v2 --bucket "$BACKUP_R2_BUCKET" \
    --query 'max_by(Contents, &LastModified).Key' --output text)
  if [ "$key" = 'None' ]; then
    echo 'No backup in the bucket.'
    exit 1
  fi
fi

encrypted=$(mktemp)
trap 'rm -f "$encrypted"' EXIT
echo "downloading $key"
s3api get-object --bucket "$BACKUP_R2_BUCKET" --key "$key" "$encrypted" > /dev/null

echo 'restoring'
# Into an empty database: it stops at the first error, such as a table that exists already.
age --decrypt --identity "$AGE_IDENTITY" "$encrypted" \
  | ${PG_RESTORE:-pg_restore} --no-owner --no-privileges --exit-on-error --dbname="$target"
echo "restored $key"
