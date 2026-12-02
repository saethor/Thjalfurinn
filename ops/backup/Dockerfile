# The `backup` service: Railway runs it weekly as a cron (.railway/railway.ts, ADR 0014). It must
# have the same Postgres major version as the database, so bump this with every Postgres upgrade
# and run ops/backup/round-trip.test.sh.
FROM postgres:18-alpine
RUN apk add --no-cache age curl
COPY --chmod=755 backup.sh /usr/local/bin/backup
ENTRYPOINT []
CMD ["/usr/local/bin/backup"]
