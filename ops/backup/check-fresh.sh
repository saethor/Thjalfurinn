#!/bin/sh
# The scheduled backup check (.github/workflows/backup-check.yml, ADR 0014): fails when the
# newest dump in the backups bucket is 8 days old or more, so a stopped backup cron is noticed.
# Lists the bucket with the read-only token. Needs the AWS CLI.
set -eu

for name in R2_ACCOUNT_ID BACKUP_R2_BUCKET BACKUP_CHECK_R2_ACCESS_KEY_ID BACKUP_CHECK_R2_SECRET_ACCESS_KEY; do
  eval "value=\${$name:-}"
  # shellcheck disable=SC2154 # set by the eval
  if [ -z "$value" ]; then
    echo "$name is not set (see .env.example)."
    exit 1
  fi
done

# Only ops/backup/round-trip.test.sh points the endpoint elsewhere. R2 doesn't take the CLI's
# default checksums, hence `when_required`.
endpoint="${BACKUP_S3_ENDPOINT:-https://$R2_ACCOUNT_ID.eu.r2.cloudflarestorage.com}"
newest=$(AWS_ACCESS_KEY_ID="$BACKUP_CHECK_R2_ACCESS_KEY_ID" \
  AWS_SECRET_ACCESS_KEY="$BACKUP_CHECK_R2_SECRET_ACCESS_KEY" \
  AWS_REQUEST_CHECKSUM_CALCULATION=when_required AWS_RESPONSE_CHECKSUM_VALIDATION=when_required \
  aws s3api list-objects-v2 --endpoint-url "$endpoint" --region auto --bucket "$BACKUP_R2_BUCKET" \
  --query 'max_by(Contents, &LastModified).LastModified' --output text)

sh "$(dirname "$0")/is-fresh.sh" "$newest"
