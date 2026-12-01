# Built on the VArda stack as a modular monolith with four contexts

We reuse the technical structure of [VArda](https://github.com/saethor/VArda) unchanged, plus Rive for animations. It is a pnpm + Turborepo monorepo, with a Vite + React SPA (TanStack Router, Query and Form) and a Hono + oRPC API. Data goes through Drizzle to Postgres, with Better Auth for sign-in and Lingui for translations. Tooling is Biome and dependency-cruiser, with Vitest in three suites plus Playwright. We start from a fresh scaffold that copies only VArda's config and standards, not its code.

The domain is split into four context packages, each with its own Postgres schema and no cross-schema foreign keys, plus `shared`:

- `family`: **Parents**, **Players**, invites
- `library`: **Exercises**, **Skills**, **Collections**, **Heroes**, built-in **Sessions**
- `training`: **Sessions**, **Session Runs**
- `progress`: everything derived from **Session Runs**

**Session Runs** are stored once and never changed. `progress` reads them through a published reader and never writes to `training`.

Adapter folders are named by role (`adapters/database/`, `adapters/storage/`, `adapters/email/`), not by technology.

## Considered Options

- **Next.js on Vercel**: rejected in favour of an SPA, which suits the offline **Session Run** better. It is also the stack the owner already knows.
- **Forking VArda**: rejected; it would mean deleting a whole unrelated domain.
