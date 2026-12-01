# Hosted in the EU on Railway, with R2 for files and Resend for email

All children's data must stay in the EU, the app is run by one person as a hobby, and the budget is a few dollars a month. The setup:

- **App:** one Railway service running the Hono API, which also serves the SPA. Railway's EU West region (Amsterdam), at `thjalfurinn.saethor.is`.
- **Database:** Railway Postgres in the same region.
- **Files:** Cloudflare R2 with EU jurisdiction. **Player** photos are only served through the API after an access check. Animations are served directly.
- **Email:** Resend's EU region, sending from `mail.thjalfurinn.saethor.is`.
- **Errors:** Sentry's EU region, with personal data scrubbed.
- **Deploys:** GitHub Actions deploys after CI passes on `main`, and migrations run before the new version takes traffic.
- **Backups:** a weekly `pg_dump` to R2 from GitHub Actions, because Railway's own backup guarantees on the Hobby plan are unclear.

## Considered Options

- **Vercel + Neon**: free, with preview deploys, but two services plus serverless limits: a 4.5 MB request cap, the function region pinned by hand, a database that sleeps when idle, and a 6-hour restore window. Railway's single place and long-running server were worth about $5 a month.
- **Cloudflare Workers**: ruled out, because keeping compute in the EU requires the Enterprise plan.
- **Fly.io**: similar, but its managed Postgres jumps from $4 to $38 a month.
- **Hetzner**: cheapest, but we would run Postgres and backups ourselves.
- **Scaleway**: EU-owned, but its database costs about €11 a month and is rising.

## Consequences

The code does not depend on the host. Moving to Fly.io or Vercel later should only touch deploy config and the database driver setup.
