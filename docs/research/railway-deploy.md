# Deploying to Railway from GitHub Actions, with migrations before traffic

Research for [#7](https://github.com/saethor/Thjalfurinn/issues/7), checking [ADR 0005](../adr/0005-eu-hosting-on-railway.md) against primary sources. Researched 2026-12-02. Prices and plan limits change, so check the linked pages before provisioning.

## Answer in brief

- **Deploy:** in the CI workflow, a `deploy` job with `needs: [ci]`, limited to pushes to `main`, runs `railway up --ci --service <id>` with a project token. Railway's own "Wait for CI" autodeploy setting is a simpler alternative that needs no token.
- **Migrations before traffic:** Railway's **pre-deploy command** runs a small Node script that calls Drizzle's runtime `migrate()`. It runs in a separate container after the build and before the new deployment starts. If it fails, the deployment stops and the old version keeps serving. A healthcheck on `/health` makes Railway wait for the new version before it takes traffic. While the migration runs, the *old* version is still serving, so migrations must stay backward compatible with it (expand, then contract).
- **Config:** `railway.json` (Config as Code) is **deprecated and stops being read on 2027-01-01**. Write `.railway/railway.ts` (Infrastructure as Code) instead. It supports `preDeploy`, `healthcheck`, `replicas` keyed by region, and `postgres()`.
- **Region:** EU West Metal, Amsterdam, id `europe-west4-drams3a`. Region is set per service, so the app, Postgres and any cron service must each be set to it.
- **Domain:** a CNAME plus a `_railway-verify` TXT record in Cloudflare. Keep the record **DNS only** (grey cloud) so TLS terminates at Railway in Amsterdam, not at a Cloudflare edge somewhere else.
- **R2:** create two buckets with jurisdiction **EU** (this cannot be changed later). The API reaches them at `https://<ACCOUNT_ID>.eu.r2.cloudflarestorage.com` with region `auto`. The photos bucket stays private. The animations bucket gets a custom domain, because `r2.dev` is rate-limited and only meant for development.
- **Resend: the ADR's "EU" claim only half holds.** `eu-west-1` (Ireland) controls where mail is *sent from*. All account data, including email metadata, logs and API records, is stored in the **US** whichever region you pick (covered by a DPA and SCCs).
- **Sentry:** EU (Frankfurt) is chosen when the organisation is created and can never be changed. Accounts, DSN keys and org settings stay in the US anyway, but event data stays in the EU. Turn off the SDK's default PII collection, keep server-side scrubbing on, and turn on "prevent storing IP addresses".
- **Backups: running the dump from GitHub Actions breaks EU residency.** GitHub-hosted runners have no region guarantee (Azure or AWS, wherever is free), so a full `pg_dump` of the Players' data would pass through a machine outside the EU. It would also need Postgres exposed on a public TCP proxy, which is billed as egress. Instead, a **Railway cron service** in Amsterdam can dump over the private network and upload to the EU R2 bucket. Railway's native volume backups may or may not be on Hobby (the sources disagree), so the ADR's reason for a custom dump still stands.
- **Cost:** roughly **$5–8 a month**, mostly Railway (the $5 Hobby fee includes $5 of usage). R2, Resend and Sentry fit their free tiers.

## 1. Railway

### Region

Railway's regions table lists **EU West Metal, Amsterdam, Netherlands, `europe-west4-drams3a`**. "Within the service settings, you can select one of the following regions", and "Volumes follow the region of the service to which they are attached." Changing a service's region later means migrating its volume. ([Deployment regions](https://docs.railway.com/reference/deployment-regions)) The page doesn't limit regions by plan.

ADR 0005 holds: Amsterdam is still offered. Region is chosen **per service**, so set the Postgres service as well as the app service.

### Pre-deploy command (migrations before traffic)

From [Pre-deploy command](https://docs.railway.com/deployments/pre-deploy-command):

- Runs "between building and deploying your application".
- "Pre-deploy commands execute in a separate container from your application." Filesystem changes aren't kept and volumes aren't mounted.
- "They execute within your private network and have access to your application's environment variables", so the private `DATABASE_URL` works.
- "If your command fails, it will not be retried and the deployment will not proceed."
- There is no time limit by default. A timeout of 1–3600 s can be set.

From [Deployments](https://docs.railway.com/reference/deployments):

- With a healthcheck, "Railway will mark the deployment as `Active` when the healthcheck succeeds". Without one, the deployment becomes Active as soon as the container starts.
- Singleton deploys remove the old deployment "with a slight overlap for zero downtime". The old deployment then gets SIGTERM, with **0 s** grace before SIGKILL by default. `RAILWAY_DEPLOYMENT_DRAINING_SECONDS` and `RAILWAY_DEPLOYMENT_OVERLAP_SECONDS` tune this.

The order of a deploy is therefore: build, then **pre-deploy (migrate)** while the old version is still serving, then start the new container, wait for the healthcheck, switch traffic, and stop the old one. A failed migration leaves the old version running. Two consequences:

1. **Migrations must be expand/contract.** The old code keeps running against the new schema for the length of the migration plus the overlap. Add columns and tables in one deploy, and drop or rename them in a later one.
2. **Set `drainingSeconds`** to a few seconds so in-flight requests (such as a Session Run sync) finish before SIGKILL.

The [GitHub autodeploys docs](https://docs.railway.com/deployments/github-autodeploys) also advise running migrations as a pre-deploy command rather than relying on "Wait for CI".

### Drizzle: which migrate to run

- `drizzle-kit migrate` reads the `.sql` files, checks the history in `drizzle.__drizzle_migrations`, and applies the missing ones. ([drizzle-kit migrate](https://orm.drizzle.team/docs/drizzle-kit-migrate))
- The runtime `migrate()` from `drizzle-orm/<driver>/migrator` does the same thing without `drizzle-kit`, so the production image doesn't need a dev dependency. ([Migrations](https://orm.drizzle.team/docs/migrations))
- In the Postgres dialect source, `migrate()` creates the `drizzle` schema and table if they're missing, then applies **all pending migrations in one transaction** (`session.transaction(...)` in [`pg-core/dialect.ts`](https://github.com/drizzle-team/drizzle-orm/blob/main/drizzle-orm/src/pg-core/dialect.ts)). A failure rolls back the whole batch. It takes no advisory lock, but one pre-deploy per deploy plus a GitHub Actions `concurrency` group means two migrations never run at once.

Recommendation: an `apps/api` build output such as `dist/migrate.js` calls `migrate(db, { migrationsFolder })`, the migrations folder ships in the image, and the pre-deploy command is `node apps/api/dist/migrate.js`. Avoid `CREATE INDEX CONCURRENTLY` in migrations, because it can't run inside a transaction.

### Config: Infrastructure as Code, not `railway.json`

The [Config as Code reference](https://docs.railway.com/config-as-code/reference) is marked: "**Config as Code is deprecated.** Prefer Infrastructure as Code". "Existing files keep working for legacy services until **2027-01-01**". [Infrastructure as Code](https://docs.railway.com/infrastructure-as-code) (`.railway/railway.ts`, TypeScript is GA) describes the whole project. `railway config plan` and `railway config apply` reconcile it with the environment. The [IaC reference](https://docs.railway.com/infrastructure-as-code/reference) documents `preDeploy` (for example `preDeploy: "npx drizzle-kit migrate"`), `healthcheck`, `healthcheckTimeout`, `start`, `replicas` keyed by region id, and `postgres("postgres")` with `db.env.DATABASE_URL`. Overlap and draining aren't documented there, so set them as service variables (`RAILWAY_DEPLOYMENT_DRAINING_SECONDS`).

A greenfield project should start on `.railway/railway.ts` and never create a `railway.json`.

### Deploy from GitHub Actions

Two documented routes:

| | `railway up` from Actions | Railway GitHub autodeploy + "Wait for CI" |
|---|---|---|
| How | A deploy job runs the CLI (container `ghcr.io/railwayapp/cli`) with `RAILWAY_TOKEN` (project token) and `railway up --ci --service <id>` ([GitHub Actions guide](https://railway.com/guides/github-actions), [CLI deploying](https://docs.railway.com/cli/deploying)) | Railway holds the deployment in WAITING until every GitHub Actions check suite on the commit has finished. A failed suite skips the deploy, and after 2 h it is skipped too ([GitHub autodeploys](https://docs.railway.com/deployments/github-autodeploys)) |
| Secret | A project token, "scoped to a specific environment and can only perform deployment-related actions" | None (GitHub App) |
| Fits ADR wording | Yes, literally | In effect (deploys only after CI passes) |

Recommendation: `railway up`, because it matches the ADR, keeps the gate visible in one workflow, and makes "only after CI passes" structural (`needs`). Sketch:

```yaml
on:
  push: { branches: [main] }
  pull_request:
concurrency: { group: deploy-production, cancel-in-progress: false } # on the deploy job
jobs:
  ci: { ... }            # pnpm check, e2e
  deploy:
    needs: [ci]
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production
    container: ghcr.io/railwayapp/cli:<pinned version>
    env:
      RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
    steps:
      - uses: actions/checkout@v5
      - run: railway up --ci --service ${{ vars.RAILWAY_SERVICE_ID }}
```

Pin the CLI version. A community report says CLI 5.3.0 stopped reading `RAILWAY_TOKEN` as a project token for `railway up` ([Station thread](https://station.railway.com/questions/railway-cli-5-3-0-breaks-git-hub-actions-3f12fa24); not official). If deploy were its own workflow instead, `workflow_run` "is triggered regardless of the conclusion of the previous workflow", so it would need an `if: github.event.workflow_run.conclusion == 'success'` ([events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)). A job with `needs` in the same workflow is simpler.

`railway up --ci` "streams only build logs and exits when the build finishes". The job doesn't wait for the healthcheck, so watch the deploy result in Railway, or check `/health` afterwards.

### Postgres

Railway Postgres is "a single node that Railway maintains", built from the official image ([PostgreSQL](https://docs.railway.com/databases/postgresql)). Template images exist for majors 13–18 ([railwayapp-templates/postgres-ssl](https://github.com/railwayapp-templates/postgres-ssl)). The app uses the private `DATABASE_URL`. Public access creates a TCP proxy and `DATABASE_PUBLIC_URL`, and "using the TCP Proxy incurs Network Egress charges". Leave public access off.

**Native backups on Hobby are unclear.** The [backups docs](https://docs.railway.com/volumes/backups) (daily kept 6 days, weekly kept 27, monthly kept 89; manual backups up to 50 % of the volume) and the [PITR docs](https://docs.railway.com/volumes/point-in-time-recovery) name no plan. Community and staff answers contradict each other. Some quote docs text saying "Backups and point-in-time recovery (PITR) are only available for customers on the Pro plan", and a more recent staff answer says Hobby has them ([thread](https://station.railway.com/questions/backups-hobby-plan-dacb8ba4)). Check for a Backups tab after provisioning. Either way, the ADR's own dump stays, because the ADR wants a copy that doesn't depend on Railway.

### Custom domain `thjalfurinn.saethor.is`

From [Working with domains](https://docs.railway.com/networking/domains/working-with-domains):

- Service Settings, then Public Networking, then `+ Custom Domain`. Add **both** the CNAME and the TXT record shown. Without the TXT record, requests "return a `404` error" even once the CNAME resolves.
- Railway issues a Let's Encrypt certificate once the domain verifies.
- With Cloudflare proxy on (orange cloud), SSL/TLS must be **Full**, and "Full (Strict) will not work as intended".
- Hobby allows 2 custom domains per service ([pricing](https://railway.com/pricing)).

Recommendation: **DNS only (grey cloud).** A proxied record would terminate TLS at Cloudflare's nearest edge, which can be outside the EU, with decrypted traffic (Parent emails, Player data) passing through. DNS only also avoids the redirect-loop and verification problems people report with the proxy on.

### Cron for the backup

Railway cron jobs "execute the start command for that service on the given schedule", in UTC, at least 5 minutes apart. If a run is still going when the next is due, the next is skipped. The service must exit when it's done ([Cron jobs](https://docs.railway.com/cron-jobs)). See section 5.

## 2. Cloudflare R2 (EU jurisdiction)

From [Data location](https://developers.cloudflare.com/r2/reference/data-location/):

- Jurisdictional restrictions "guarantee that objects in a bucket are stored within a specific jurisdiction". The EU jurisdiction is `eu`.
- Dashboard: Create bucket, then Location, then **Specify jurisdiction**, then **EU**. The jurisdiction "cannot be changed" after creation, and a location hint (`weur`) is only best effort. Jurisdiction is the guarantee.
- S3 endpoint: `https://<ACCOUNT_ID>.eu.r2.cloudflarestorage.com`. Jurisdictional buckets can only be reached through their jurisdictional endpoint. The S3 region is `auto` ([S3 API](https://developers.cloudflare.com/r2/api/s3/api/)).

Public bucket (animations) ([Public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/)):

- "Public access through `r2.dev` subdomains is rate-limited and should only be used for development purposes."
- A custom domain needs the zone "in the same account as the R2 bucket". `saethor.is` is already on the owner's Cloudflare account, so e.g. `media.thjalfurinn.saethor.is`. The custom-domain API takes a `cf-r2-jurisdiction: eu` header, so EU buckets support it ([API](https://developers.cloudflare.com/api/resources/r2/subresources/buckets/subresources/domains/subresources/custom/methods/create/)).
- Cloudflare's cache serves public objects from edges worldwide. That's fine for animations, which aren't personal data.

Private bucket (Player photos): no public access and no custom domain. The API reads and writes with an R2 API token scoped to that bucket (Object Read & Write) through the EU endpoint, and streams photos to the Parent after the access check, as the ADR says. Backups go in a third bucket (or a prefix in the private one) with a separate token that can write only to it.

Pricing ([R2 pricing](https://developers.cloudflare.com/r2/pricing/)): Standard storage $0.015/GB-month, Class A $4.50/M, Class B $0.36/M, egress free. Free tier per month: 10 GB-month, 1 M Class A, 10 M Class B. The page doesn't say whether the free tier covers jurisdictional buckets (not verified). Without it, a few GB would cost cents.

## 3. Resend (EU region and `mail.thjalfurinn.saethor.is`)

[Choosing a region](https://resend.com/docs/dashboard/domains/regions):

- Regions are us-east-1, **eu-west-1 (Ireland)**, sa-east-1 and ap-northeast-1. The region is chosen per domain when it's added. The API default is us-east-1. Changing it means deleting the domain, adding it again, and redoing DNS.
- "Region selection controls where your emails are routed and sent from. It does not control where customer data is stored." "All account data, including email metadata, logs, and API records, is stored in the United States … regardless of the sending region you select."

[GDPR](https://resend.com/security/gdpr): "there is no setting today that moves stored data to the EU". An Article 28 DPA is pre-signed for every account, and transfers rely on SCCs (plus the EU–US Data Privacy Framework).

[Forge](https://resend.com/docs/forge), Resend's new sending engine, is opt-in and "runs only in North Virginia (`us-east-1`)". **Leave Forge off.**

What leaves the EU: Parents' email addresses, subjects and delivery metadata (magic-link and invite emails). No Player data is in these emails if templates avoid Player names. That fits ADR 0005's literal "children's data in the EU", but not "everything in the EU" as the README says. Options:

- Accept it, and say so in a short ADR amendment (Parent addresses in the US under SCCs).
- Or use an EU-stored provider. Scaleway Transactional Email (Paris, `fr-par` only) has 300 free emails a month, then €0.25 per 1,000 ([TEM FAQ](https://www.scaleway.com/en/docs/transactional-email/faq/), [capabilities](https://www.scaleway.com/en/docs/transactional-email/reference-content/tem-capabilities-and-limits/)). Its data-storage terms weren't verified here.

Domain records, if Resend is kept ([Cloudflare guide](https://resend.com/docs/knowledge-base/cloudflare)). For sending from the subdomain `mail.thjalfurinn.saethor.is`, the names are relative to the `saethor.is` zone:

| Type | Name | Value |
|---|---|---|
| MX | `send.mail.thjalfurinn` | `feedback-smtp.eu-west-1.amazonses.com` (copy it from the dashboard), priority 10 |
| TXT (SPF) | `send.mail.thjalfurinn` | `"v=spf1 include:amazonses.com ~all"` |
| TXT (DKIM) | `resend._domainkey.mail.thjalfurinn` | key from Resend, DNS only |
| TXT (DMARC, recommended) | `_dmarc.mail.thjalfurinn` | start with `v=DMARC1; p=none;`, tighten later |

"Sign in to Cloudflare" on Resend's Domains page can add these through Domain Connect. All MX records for a domain must point at the same region, or verification reports a "region-mismatch" error.

Free plan ([pricing](https://resend.com/pricing)): 3,000 emails a month, **100 a day**, 3 domains, 30-day retention. That's plenty for magic links and invites.

## 4. Sentry (EU region, personal data scrubbed)

[Data storage location](https://docs.sentry.io/organization/data-storage-location/):

- US (Iowa) or **EU (Frankfurt)**, chosen in "Data Storage Location" when the **organization is created**. "Once selected, your data storage location can't be changed". Switching means creating a new organisation.
- Kept in the EU: errors, transactions, spans, logs, replays, releases and source maps.
- Kept in the US whatever you choose: login accounts, DSN keys, org settings, audit logs, project metadata, cron check-ins, and support tickets.
- EU ingest uses `o<id>.ingest.de.sentry.io` ([IP ranges](https://docs.sentry.io/security-legal-pii/security/ip-ranges/)). The DSN from an EU organisation already points there.

The Developer (free) plan has 1 seat, 5k errors, 50 replays and 30-day lookback. The pricing table marks data residency as included ([pricing](https://sentry.io/pricing/)).

Client-side scrubbing (Node and browser SDKs; [options](https://docs.sentry.io/platforms/javascript/configuration/options/)):

- `sendDefaultPii` is deprecated in favour of **`dataCollection`** (SDK ≥ 10.57). In v10 its defaults apply only when it's set, and in v11 always. By default it collects a lot: `userInfo` (id, email, username, IP), cookies, headers, **request and response bodies**, query values, and stack-frame locals. Set at least:
  `dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false, databaseQueryData: false, stackFrameVariables: false }`. Session Run sync bodies and Better Auth requests would otherwise be captured.
- Don't call `Sentry.setUser()` with emails. If a reference is needed, use an opaque login-account id. "Data from `Sentry.setUser()` is always sent."
- Use `beforeSend` and `beforeBreadcrumb` as a backstop to strip anything left over (for example, URLs containing Player ids or invite tokens).
- **Session Replay:** if it's used at all, keep the defaults `maskAllText: true` and `blockAllMedia: true` ([replay privacy](https://docs.sentry.io/platforms/javascript/guides/react/session-replay/privacy/)), which block Player Card photos. Leaving Replay off is simpler.

Server-side ([server-side scrubbing](https://docs.sentry.io/security-legal-pii/scrubbing/server-side-scrubbing/)): "Data scrubbing is enabled by default". It covers password, secret, token, bearer and card-like values. In **Organization** Settings, then Security & Privacy, keep the default scrubbers on, turn on **prevent storing IP addresses**, and add sensitive fields such as `email`, `pin`, `photo`, `name`. Org settings override project settings.

Upload source maps from CI with an org auth token (a GitHub secret). They're stored in the EU region.

## 5. Weekly `pg_dump` to R2

ADR 0005 says to run it from GitHub Actions. Two problems with that:

1. **Residency:** GitHub-hosted Linux runners come from "a multi-cloud compute pool" on AWS or Azure ([GitHub-hosted runners](https://docs.github.com/en/actions/reference/virtual-environments-for-github-hosted-runners)). Standard runners can't be pinned to a region. Only Azure private networking or GHE.com data residency (Enterprise) can. A full dump of every Player's data would be decrypted and handled outside the EU.
2. **Exposure and cost:** the runner would need `DATABASE_PUBLIC_URL`, so Postgres would always be on a public TCP proxy, and the dump is billed as egress.

**Recommendation:** a small **Railway cron service** in EU West, for example on schedule `0 3 * * 0`, using an image with the matching `postgres:<major>` client plus `aws` CLI or `rclone`. It runs `pg_dump -Fc "$DATABASE_URL"` over the private network, optionally encrypts with `age` (the private key kept offline), uploads to `s3://thjalfurinn-backups/` on the EU endpoint, and exits. Lifecycle rules on the bucket delete dumps older than, say, 8 weeks ([R2 object lifecycles](https://developers.cloudflare.com/r2/buckets/object-lifecycles/)). Data never leaves the EU and Postgres stays private. The cron service is billed only for the minute it runs.

pg_dump's major version must be at least the server's, so pin the client image to the Postgres major Railway provisioned (`SHOW server_version`).

GitHub Actions can still own the *schedule's health*: a weekly workflow can list the bucket with a read-only token and fail if the newest object is more than 8 days old. Object metadata isn't personal data. Restore-test the dump into the local Docker Postgres every few months.

This is a change from the ADR's wording ("from GitHub Actions"). It needs an ADR update if accepted.

## 6. Rough monthly cost

Railway prices ([pricing](https://railway.com/pricing)): RAM ~$10 per GB-month, CPU ~$20 per vCPU-month, volume $0.15 per GB-month, egress $0.05/GB. The Hobby plan is $5 a month and includes $5 of usage.

| Item | Estimate |
|---|---|
| Railway Hobby fee | $5.00 (includes $5 usage) |
| App service, Node idle ~150–250 MB, low CPU | ~$2–3 usage |
| Postgres ~150–250 MB, 1 GB volume | ~$2–3 usage |
| Pre-deploy and backup cron (minutes a week) | < $0.10 |
| Egress (small app, R2 serves animations) | < $0.50 |
| **Railway total** | **~$5–8** (usage over $5 is billed on top) |
| Cloudflare R2 (< 10 GB) | $0 in the free tier (cents if jurisdictional buckets are excluded) |
| Resend Free | $0 |
| Sentry Developer | $0 |
| Cloudflare DNS | $0 |
| **Total** | **~$5–8 a month** |

The usage figures are estimates from the per-second rates, not measurements. Railway shows actual usage after a week of running. Set a usage limit in Railway so a runaway can't bill more than ~$10.

## Provisioning checklist

Do these in order, later, when the app is ready to deploy. Nothing here has been created.

**Railway**

1. Create a Railway account and subscribe to **Hobby** ($5). Set a usage limit (e.g. $10) under Workspace, then Usage.
2. Create project `thjalfurinn`, environment `production`.
3. Add **Postgres**. In its settings, set region **EU West Metal (Amsterdam)** before data goes in, and confirm the volume is in the same region. Leave Public Networking **off**.
4. Add the app service from the GitHub repo (or empty, deployed by `railway up`). Set region **EU West Metal**. Set variables: `DATABASE_URL=${{Postgres.DATABASE_URL}}`, `RAILWAY_DEPLOYMENT_DRAINING_SECONDS=10`, plus the app secrets (Better Auth, R2, Resend, Sentry DSN).
5. Commit `.railway/railway.ts` with `preDeploy: "node apps/api/dist/migrate.js"`, `healthcheck: "/health"`, `replicas: { "europe-west4-drams3a": 1 }` and `postgres("postgres")`. Run `railway config plan`, then `railway config apply`. Don't create `railway.json`.
6. Check the Postgres service for a Backups tab. If Hobby has it, turn on the weekly schedule as a second line of defence.
7. Project Settings, then Tokens: create a **project token** for `production`. Add it as GitHub secret `RAILWAY_TOKEN` in a `production` environment, and the service id as variable `RAILWAY_SERVICE_ID`.
8. Add the `deploy` job (`needs: [ci]`, main pushes only, `concurrency`, pinned CLI image) to the CI workflow.

**Domain**

9. In Railway, add custom domain `thjalfurinn.saethor.is`. In Cloudflare DNS for `saethor.is`, add the CNAME `thjalfurinn` and the TXT (`_railway-verify.thjalfurinn`) exactly as shown, both **DNS only**. Wait for the green check and the certificate.

**Cloudflare R2**

10. Enable R2 on the Cloudflare account (a payment method may be required even for the free tier).
11. Create buckets with **Location: Specify jurisdiction, then EU**: `thjalfurinn-photos` (private), `thjalfurinn-media` (public animations), `thjalfurinn-backups` (private).
12. On `thjalfurinn-media`, connect custom domain `media.thjalfurinn.saethor.is`. Leave `r2.dev` off.
13. On `thjalfurinn-backups`, add a lifecycle rule to delete objects after ~56 days.
14. Create R2 API tokens: (a) the app gets Object Read & Write on `photos` and `media`; (b) the backup cron gets Object Write on `backups`; (c) the backup check in GitHub Actions gets Object Read on `backups`. Note the account id. The endpoint is `https://<ACCOUNT_ID>.eu.r2.cloudflarestorage.com`, region `auto`.

**Backups**

15. Add a Railway service `backup` in EU West with a cron schedule `0 3 * * 0`, an image with the matching `postgres` client and an S3 client, the private `DATABASE_URL` and token (b). Optionally add an `age` public key, and keep the private key offline.
16. Run it once by hand, download the dump, and `pg_restore` it into local Docker Postgres.
17. Add a weekly GitHub Actions check that fails if the newest backup is more than 8 days old.

**Email**

18. Decide: Resend (account data in the US) or an EU-stored provider. Record the choice in ADR 0005.
19. If Resend: create the account, add domain `mail.thjalfurinn.saethor.is` with region **eu-west-1** (it can't be switched later without re-adding the domain). Use "Sign in to Cloudflare" or add the MX, SPF, DKIM and DMARC records above, all DNS only. Leave Forge **off**. Create a sending-only API key and set it on the app service.

**Sentry**

20. Create the Sentry organisation with Data Storage Location **EU (Frankfurt)**. This can't be changed later.
21. Create projects `api` (Node) and `web` (React), and put their DSNs (`…ingest.de.sentry.io`) in app variables.
22. In Organization Settings, then Security & Privacy: keep the default scrubbers on, turn on prevent storing IP addresses, and add sensitive fields (`email`, `pin`, `photo`, `name`).
23. In both SDKs, set `dataCollection` to off for userInfo, cookies, headers, bodies, query params, DB data and stack locals. Leave Replay off or keep the masking defaults. Add a `beforeSend` backstop.
24. Create an org auth token for source-map upload and store it as a GitHub secret.

**Last**

25. Push to `main`, watch the CI, then deploy, then pre-deploy migrate, then healthcheck, then Active. Load `https://thjalfurinn.saethor.is/health`.
