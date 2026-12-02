# Backups and restoring them

Why this setup: [ADR 0014](../adr/0014-player-data-stays-in-the-eu-eea.md). The pieces:

- **`backup`** (Railway cron, Amsterdam, Mondays 02:00 UTC): `ops/backup/backup.sh` in the image `ops/backup/Dockerfile`. It runs `pg_dump` over the private network, encrypts it with `age` for the owner's public key, and uploads `thjalfurinn-<UTC time>.dump.age` to the private EU bucket `thjalfurinn-backups`. The bucket's lifecycle rule deletes dumps after 56 days (8 weeks), and its lock rule stops the cron's token from deleting or overwriting them before that.
- **Backup check** (`.github/workflows/backup-check.yml`, daily): `ops/backup/check-fresh.sh` lists the bucket with the read-only token and fails when the newest dump is 8 days old or more. A failed run emails the repository owner: the cron has stopped. Look at the `backup` service's logs in Railway.
- **Restore test** (CI job `backup`, every push): `ops/backup/round-trip.test.sh` runs the real image against a local Postgres 18 and an S3-compatible store (the Versity S3 gateway standing in for R2), checks freshness, and restores into a second Postgres with `restore.sh`.

The private key lives only in the password manager and one offline copy. Losing it loses every backup.

## Restoring into local Postgres

Needs Docker, `age` and the AWS CLI (`brew install age awscli`).

1. Start the local Postgres and make an empty database for the restore:

   ```sh
   pnpm db:up
   docker compose exec postgres createdb -U thjalfurinn thjalfurinn_restore
   ```

2. Put the private key in a file only you can read, for as long as the restore takes:

   ```sh
   umask 077 && pbpaste > /tmp/backup-identity.txt   # after copying it from the password manager
   ```

3. Restore the newest dump (or name one, `thjalfurinn-2026-12-07T020000Z.dump.age`, instead of `latest`). The read-only token from `.env.provision` (`BACKUP_CHECK_R2_…`) can read the bucket. `pg_restore` runs inside the Postgres container, so the database URL is as it sees itself:

   ```sh
   R2_ACCOUNT_ID=… BACKUP_R2_BUCKET=thjalfurinn-backups \
   BACKUP_READ_R2_ACCESS_KEY_ID=… BACKUP_READ_R2_SECRET_ACCESS_KEY=… \
   AGE_IDENTITY=/tmp/backup-identity.txt \
   PG_RESTORE='docker compose exec -T postgres pg_restore' \
   sh ops/backup/restore.sh latest postgres://thjalfurinn:thjalfurinn@localhost:5432/thjalfurinn_restore
   ```

4. Check the data is there, then remove the key and, when done, the database (it holds Players' data):

   ```sh
   docker compose exec postgres psql -U thjalfurinn -d thjalfurinn_restore -c '\dt auth.*'
   rm /tmp/backup-identity.txt
   docker compose exec postgres dropdb -U thjalfurinn thjalfurinn_restore
   ```

To restore into production instead, restore into a new Railway Postgres in Amsterdam (never onto a machine outside the EU/EEA) and point the services' `DATABASE_URL` at it.

## After a Postgres major upgrade

`pg_dump` must match the server's major version. Bump `FROM postgres:18-alpine` in `ops/backup/Dockerfile` and `postgres:18` in `round-trip.test.sh`, `docker-compose.yml` and CI together, then run `sh ops/backup/round-trip.test.sh` and do one restore of a real dump as above.
