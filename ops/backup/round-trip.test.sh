#!/bin/sh
# The restore test (ADR 0014): the backup image dumps a Postgres 18 database, encrypts it and
# uploads it to an S3-compatible store (the Versity S3 gateway standing in for R2); the freshness check passes; and
# `restore.sh` brings the newest dump back into another Postgres with the private key. Run in CI,
# and by hand after a Postgres major upgrade. Needs Docker, age and the AWS CLI.
set -eu

here="$(cd "$(dirname "$0")" && pwd)"
run="t54-$$"
work=$(mktemp -d)
network="backup-test-$run"

cleanup() {
  docker rm -f "source-$run" "target-$run" "store-$run" > /dev/null 2>&1 || true
  docker network rm "$network" > /dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT

fail() { echo "$1"; exit 1; }

echo '› starting Postgres (source and target) and the object store'
docker network create "$network" > /dev/null
for name in source target; do
  docker run -d --name "$name-$run" --network "$network" -p 127.0.0.1::5432 \
    -e POSTGRES_USER=thjalfurinn -e POSTGRES_PASSWORD=thjalfurinn -e POSTGRES_DB=thjalfurinn \
    postgres:18 > /dev/null
done
docker run -d --name "store-$run" --network "$network" -p 127.0.0.1::7070 versity/versitygw:v1.11.0 \
  --access backup-test --secret backup-test-secret --region auto posix /tmp > /dev/null
store_port=$(docker port "store-$run" 7070/tcp | head -1 | sed 's/.*://')

# retry <what> <command...>: runs the command until it succeeds, for up to 60 seconds.
retry() {
  what="$1"; shift
  tries=0
  until "$@" > /dev/null 2>&1; do
    tries=$((tries + 1))
    [ "$tries" -lt 60 ] || fail "Gave up waiting for $what."
    sleep 1
  done
}

# Over TCP, which only answers once the image's init has restarted the server for real.
for name in source target; do
  retry "Postgres ($name)" docker exec "$name-$run" psql -h 127.0.0.1 -U thjalfurinn -d thjalfurinn -c 'select 1'
done

docker exec "source-$run" psql -q -U thjalfurinn -d thjalfurinn -c \
  "create schema family; create table family.players (id text primary key, name text);
   insert into family.players values ('p1', 'Saga');"

export AWS_ACCESS_KEY_ID=backup-test AWS_SECRET_ACCESS_KEY=backup-test-secret
export BACKUP_S3_ENDPOINT="http://127.0.0.1:$store_port" BACKUP_R2_BUCKET=backups R2_ACCOUNT_ID=unused
retry 'the object store' aws --endpoint-url "$BACKUP_S3_ENDPOINT" --region auto s3api create-bucket \
  --bucket backups --create-bucket-configuration LocationConstraint=auto

age-keygen -o "$work/identity.txt" 2> /dev/null
public_key=$(age-keygen -y "$work/identity.txt")

echo '› running the backup image'
docker build -q -t "thjalfurinn-backup:$run" "$here" > /dev/null
docker run --rm --network "$network" \
  -e DATABASE_URL="postgres://thjalfurinn:thjalfurinn@source-$run:5432/thjalfurinn" \
  -e BACKUP_AGE_PUBLIC_KEY="$public_key" -e R2_ACCOUNT_ID=unused -e BACKUP_R2_BUCKET=backups \
  -e BACKUP_R2_ACCESS_KEY_ID=backup-test -e BACKUP_R2_SECRET_ACCESS_KEY=backup-test-secret \
  -e BACKUP_S3_ENDPOINT="http://store-$run:7070" \
  "thjalfurinn-backup:$run" || fail 'The backup image failed.'
docker image rm "thjalfurinn-backup:$run" > /dev/null

echo '› checking the newest backup is fresh'
BACKUP_CHECK_R2_ACCESS_KEY_ID=backup-test BACKUP_CHECK_R2_SECRET_ACCESS_KEY=backup-test-secret \
  sh "$here/check-fresh.sh" || fail 'The freshness check failed right after a backup.'

echo '› restoring the newest backup into the target'
BACKUP_READ_R2_ACCESS_KEY_ID=backup-test BACKUP_READ_R2_SECRET_ACCESS_KEY=backup-test-secret \
  AGE_IDENTITY="$work/identity.txt" PG_RESTORE="docker exec -i target-$run pg_restore" \
  sh "$here/restore.sh" latest 'postgres://thjalfurinn:thjalfurinn@localhost:5432/thjalfurinn' \
  || fail 'The restore failed.'

restored=$(docker exec "target-$run" psql -At -U thjalfurinn -d thjalfurinn -c 'select name from family.players')
[ "$restored" = 'Saga' ] || fail "The restored database has '$restored' instead of the Player 'Saga'."

echo 'round-trip.test.sh: ok'
