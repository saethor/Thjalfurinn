# Player data stays in the EU/EEA, on Railway with R2, Resend and Sentry

**Players** are children, the app is run by one person as a hobby, and the budget is a few dollars a month. Every provider we can afford is a US company, so "in the EU" means where data is stored and processed, not who owns the provider. The bar:

- **Player** data (name, shirt number, PIN hash, Session Runs, points, photos, anything about a child) is stored and processed only in the EU/EEA. The EEA counts because the owner, the **Players** and their devices are in Iceland.
- **Parent** account data (email address, sign-in email metadata) may be stored by a provider in the US under a DPA and SCCs.
- No email carries **Player** data. Emails go only to **Parents** and hold only sign-in content. A feature that would email anything about a **Player** needs its own decision.

The setup:

- **App:** one Railway service running the Hono API, which also serves the SPA. Railway's EU West region (Amsterdam), at `thjalfurinn.saethor.is`.
- **Database:** Railway Postgres in the same region.
- **Files:** Cloudflare R2 with EU jurisdiction. **Player** photos are only served through the API after an access check. Animations are served directly.
- **Email:** Resend, sending from its EU region at `mail.thjalfurinn.saethor.is`. Everything it holds, including the emails themselves (kept 30 days), their metadata, its logs and account data, is stored in the US whatever the sending region. That data is about **Parents** only, which the bar allows.
- **Errors:** Sentry's EU region. Event data is stored in Frankfurt, while login, DSN keys and org settings are stored in the US and hold no **Player** data. Personal data is scrubbed in the SDK (no default data collection, no `setUser` with an email, a `beforeSend` backstop) and on the server (default scrubbers on, IP storage off, `name`, `pin`, `email` and `photo` added). Session Replay is off.
- **Deploys:** GitHub Actions deploys after CI passes on `main`, and migrations run before the new version takes traffic.
- **Backups:** a Railway cron service in Amsterdam runs a weekly `pg_dump` over the private network. It encrypts the dump with `age` and uploads it to a private EU R2 bucket with a write-only token. The cron service holds only the public key; the private key is kept in the owner's password manager and in one offline copy. A lifecycle rule keeps 8 weeks of dumps. GitHub Actions only checks, with a read-only token, that the newest dump is less than 8 days old. A restore into local Postgres is tested at setup and after each Postgres major upgrade. We keep our own dump because Railway's backup guarantees on the Hobby plan are unclear.

## Considered Options

- **A weekly `pg_dump` from GitHub Actions**: the original plan. Dropped because GitHub's runners have no region guarantee, so every child's data would leave the EU/EEA each week, and Postgres would need a public proxy.
- **Every kind of personal data in the EU/EEA, Parents' included**: would rule out Resend. Scaleway Transactional Email (France only, free at our volume) and Lettermint (Netherlands, a hard cap of 300 emails a month on the free tier) both qualify. We kept Resend, because the bar allows **Parent** data in the US and Resend only ever sees **Parents**.
- **Vercel + Neon**: free, with preview deploys, but two services plus serverless limits: a 4.5 MB request cap, the function region pinned by hand, a database that sleeps when idle, and a 6-hour restore window. Railway's single place and long-running server were worth about $5 a month.
- **Cloudflare Workers**: ruled out, because keeping compute in the EU requires the Enterprise plan.
- **Fly.io**: similar, but its managed Postgres jumps from $4 to $38 a month.
- **Hetzner**: cheapest, but we would run Postgres and backups ourselves.
- **Scaleway hosting**: EU-owned, but its database costs about €11 a month and is rising.

## Consequences

- The code does not depend on the host. Moving to Fly.io or Vercel later should only touch deploy config and the database driver setup.
- The email provider sits behind a port, so moving to an EU-stored provider is an adapter and config change.
- Losing the `age` private key means losing the backups.
