# What to reuse from VArda for the API, web and auth scaffold

Research for [#3](https://github.com/saethor/Thjalfurinn/issues/3). Read against [saethor/VArda](https://github.com/saethor/VArda) at commit [`690f61d`](https://github.com/saethor/VArda/tree/690f61d0696d07b3cc854c6697c2413b76103393) (22 Nov 2026). The repo is public. In this file, `V:path` means that path at that commit, for example `V:apps/api/src/app.ts` is <https://github.com/saethor/VArda/blob/690f61d0696d07b3cc854c6697c2413b76103393/apps/api/src/app.ts>. Library facts not shown in VArda's code come from the official docs, linked where used.

## The answer in short

Almost all of VArda's wiring can be copied with only renames: `createApp(adapters)`, `main.ts` + `env.ts`, the oRPC contract and router pattern, typed errors, the Drizzle schema-per-context setup with one migrations folder per context, `migrate.ts`, `createTestApp` / `createRealApp`, the behaviour suites and the two Vitest configs, the oRPC + TanStack Query client, and the Lingui strict compile. The repo already has VArda's config (tsconfig, Biome, dependency-cruiser, docker init, `.env.example`), adapted.

Four parts are VArda-specific or missing and have to be built new:

1. **Sign-in methods.** VArda signs in with email + password and passkeys. Þjálfurinn needs magic link (with an email adapter) + passkeys + the `admin` plugin, so `auth/options.ts`, the generated `auth/schema.ts`, its migrations and the web `sign-in.ts` change.
2. **The API does not serve the SPA in VArda.** Its ADR 0006 puts the web app on a CDN, and `app.ts` has no static serving. Þjálfurinn's ADR 0005 has one Railway service serving both, so static serving with a fallback to `index.html` is new.
3. **No language picker.** VArda follows the browser's first language, falls back to English, and stores nothing. Þjálfurinn wants Icelandic as the default and a picker.
4. **Player Mode** ([ADR 0004](../adr/0004-player-mode-lives-in-the-parent-session.md)) has no counterpart. VArda's per-request context is `{ person }`. Ours needs the Parent plus the active Player, and audience middleware for Parent, Player and Admin.

There is also one conflict with our own rules. VArda names adapter folders by technology (`adapters/postgres/`, `adapters/local-disk/`). Our ADR 0003 and CODING_STANDARDS name them by role (`adapters/database/`, `adapters/storage/`). So rename the folders when copying, and don't follow VArda here.

## 1. Hono + oRPC, contract-first

**How VArda does it**

- **Contracts.** Each context owns `src/contract.ts`, written with `oc` from `@orpc/contract` and Zod. `packages/contract` only composes them under one key per context: `{ shared, plan, record }` and `type Contract` (`V:packages/contract/src/index.ts`).
- **Base procedure.** Shared exports `signedInProcedure = oc.errors({ UNAUTHORIZED: … })` as the base for every procedure that needs a signed-in person (`V:packages/shared/src/contract.ts`). Other contexts import it from `@varda/shared/contract` (`V:packages/record/src/contract.ts`).
- **Implementation.** Each context implements its own slice in `src/adapters/rpc.ts`:
  - `implement(xContract).$context<SharedContext>()`, then `createXRouter(adapters)` returns `os.router({...})` (`V:packages/shared/src/adapters/rpc.ts`, `V:packages/record/src/adapters/rpc.ts`).
  - `SharedContext = { person: PersonId | null }` is owned by Shared.
- **The audience middleware is `requirePerson`.** It throws `ORPCError('UNAUTHORIZED')` when `context.person` is null and narrows the context. Note: it is **copied into each context's `rpc.ts`**, not exported from Shared.
- **Typed errors.** Use cases throw `Error` subclasses named in domain words (`V:packages/record/src/domain/errors.ts`). Each handler catches the errors it knows and rethrows them through the contract's `errors.X({ data })`. Anything else becomes a 500 (VArda ADR 0006, `V:docs/adr/0006-typescript-stack.md`).
- **Composition.** `apps/api/src/router.ts` does `implement(contract).$context<SharedContext>().router({ shared: createSharedRouter(...), plan: {}, record: createRecordRouter({ ...adapters.record, coachingAccess: sharedReaders.coachingAccess }) })`. This is also where a context's published reader is wired into another context's port.
- **HTTP.** `apps/api/src/app.ts` builds the Hono app:
  - `GET /health`;
  - `/api/auth/*` goes to `adapters.auth.handle(req)`;
  - `/rpc/*` resolves `person = await adapters.auth.personFor(req)`, then `RPCHandler.handle(req, { prefix: '/rpc', context: { person } })`;
  - one `bodyLimit` in front of a single upload procedure.

**Copy as-is (renamed):** the contract package, the `$context` + `router.ts` composition, the error-translation pattern, the `RPCHandler` mount and `/health`. Versions VArda pins: `hono` 4.13.18, `@hono/node-server` 2.1.8, `@orpc/*` 1.16.2, `zod` 4.6.6 (`V:apps/api/package.json`).

**Adapt:**

- **Per-request context.** Make it `{ parent: ParentId | null, player: PlayerId | null, isAdmin: boolean }` or similar. It is filled by the auth adapter from the Better Auth session (see section 2).
- **Audience middleware.** Write one middleware per audience (`requireParent`, `requirePlayer`, `requireAdmin`) with matching base procedures in `shared/contract.ts`, each declaring its typed errors (`UNAUTHORIZED`, plus perhaps `FORBIDDEN`). Consider exporting the middleware once from Shared instead of copying `requirePerson` into each context as VArda does.
- **Body limit.** The VArda-specific `placeBodyLimit` (watch-file upload) has a likely analogue in the Player photo upload.

## 2. Better Auth inside `apps/api`

**How VArda does it**

- **Two auth files.**
  - `apps/api/src/auth/options.ts` builds the shared options: the `drizzleAdapter(db, { provider: 'pg', schema, schemaName: 'auth' })`, `emailAndPassword`, and the `passkey({ rpID, origin, rpName })` and `lastLoginMethod()` plugins.
  - `better-auth.ts` builds the running instance from those options, and `cli-config.ts` builds the instance for the CLI from the same options, with `drizzle.mock()`. So `pnpm auth:generate` (`auth@1.7.25 generate --output src/auth/schema.ts`) cannot drift from the app.
- **Separate auth schema.** Better Auth's tables live in a Postgres `auth` schema (`pgSchema('auth')` in `V:apps/api/src/auth/schema.ts`). They have their own drizzle-kit config and migrations folder (`V:apps/api/drizzle.config.ts`, `V:apps/api/src/auth/migrations.ts`).
- **The `Auth` port** (`V:apps/api/src/adapters.ts`) is `{ personFor(request), handle(request) }`. "User" appears only inside the auth adapter. A `databaseHooks.user.create.after` hook creates the domain person, and `personFor` re-creates it as a safety net if the hook failed.
- **Dev menu.** A dev-only Better Auth plugin (`V:apps/api/src/auth/dev-menu.ts`) adds `/api/auth/dev/persons` and `/api/auth/dev/impersonate`. It is registered only when `VARDA_DEV_MENU === 'true'`.
- **Same origin.** `BETTER_AUTH_URL` is the **web app's origin**. In development, Vite proxies `/rpc` and `/api/auth` to the API, so cookies are same-site and no CORS is needed (`V:apps/web/vite.config.ts`, `V:.env.example`). The passkey `rpID` is taken from that origin.

**Copy as-is (renamed):**

- the `options.ts` / `cli-config.ts` / `better-auth.ts` split;
- the `auth` schema and its migrations folder;
- the `Auth` port, and the after-create hook with its safety net, mapping "user" to **Parent**;
- the dev menu (switching between seeded Parents is just as useful here);
- the single `sign-in.ts` web module that wraps Better Auth (already enforced by our dependency-cruiser rule).

**VArda-specific / new:**

- **Sign-in methods.** Replace `emailAndPassword` with `magicLink({ sendMagicLink: async ({ email, url, token }, ctx) => … })` from `better-auth/plugins`. Links expire after 300 s by default, and `disableSignUp` defaults to false ([docs](https://www.better-auth.com/docs/plugins/magic-link)). `sendMagicLink` should call an **email port** (`adapters/email/`, Resend in production, a fake in tests). VArda has no email adapter at all. The web side uses `magicLinkClient()` from `better-auth/client/plugins`.
- **Admin.** Add `admin()` from `better-auth/plugins`. It adds fields to `user` (`role`, `banned`, `banReason`, `banExpires`) and one to `session`. Admins are those with an `adminRoles` role or listed in `adminUserIds` ([docs](https://www.better-auth.com/docs/plugins/admin)). Regenerate `schema.ts` after adding both plugins, then generate a migration.
- **Player Mode** (ADR 0004). The auth adapter's `personFor` becomes something like `whoFor(request) → { parent, player, isAdmin } | null`. Where the active Player is stored on the session (a Better Auth session field, or a `family`-owned table keyed by session ID) is still open; VArda has no precedent for it. The passkey step-up needed to leave Player Mode is also new.

## 3. Drizzle: a schema per context, migrations, seed

**How VArda does it**

- **Schema and migrations per context.** Each context has `src/adapters/postgres/schema.ts` with `pgSchema('<context>')` and a `drizzle.config.ts` whose output is `src/adapters/postgres/migrations` (`V:packages/shared/drizzle.config.ts`). It exports `{ name, folder }` from a `./migrations` package subpath (`V:packages/shared/src/adapters/postgres/migrations.ts`, `V:packages/shared/package.json`).
- **No foreign keys between schemas.** Cross-context references are identity only.
- **IDs are UUIDv7**, made by an `ids` port: `uuid` v7 in `V:apps/api/src/ids.ts`, and the deterministic `createSequentialIds` fake in tests.
- **Real-adapter factory.** Each context exports `createXAdapters({ db, ids, … })` from `index.ts` (`V:packages/record/src/adapters/real.ts`).
- **`migrate.ts`** (`V:apps/api/src/migrate.ts`) loops over `[sharedMigrations, recordMigrations, authMigrations]`. It calls Drizzle's `migrate` with `migrationsSchema: 'drizzle'` and **a separate `migrationsTable: __<name>_migrations` per folder**. The comment explains why: the migrator skips any migration older than the newest one recorded in its table.
- **`seed.ts`** (`V:apps/api/src/seed.ts`):
  - refuses any `DATABASE_URL` whose host isn't localhost;
  - builds the real adapters the way `main.ts` does;
  - signs up the dev persons through Better Auth;
  - writes domain data through `createRouterClient(createRouter(...), { context })`, so seeded data goes through the same procedures as real use;
  - is idempotent.

**Copy as-is (renamed):** all of it. Use folders named `adapters/database/` instead of `adapters/postgres/`, with one migrations entry each for `shared`, `family`, `library`, `training`, `progress` and `auth`. Keep the separate migrations table per folder, which is easy to miss.

**VArda-specific:** `fill-in-stones.ts`, `dev-stones.ts`, the recordings directory. Our seed would add dev Parents and Players plus the Drill library and the built-in Sessions. The 29 Drills are real content, which may argue for a separate content import rather than a dev seed; that is a separate decision.

## 4. `main.ts` and the environment

`V:apps/api/src/main.ts` is the only code that reads the environment and opens connections (VArda ADR 0008). `env.ts` has a single `required(name)` that throws and names the missing variable. `main.ts` builds `drizzle({ client: new Pool(...) })`, the `ids` adapter, each context's real adapters and the auth adapter, then calls `serve({ fetch: app.fetch, port })`.

There is no build step. `node src/main.ts` runs the TypeScript directly (Node 24 type stripping; `tsconfig` has `erasableSyntaxOnly`, `allowImportingTsExtensions` and `noEmit`), and scripts load `.env` with `--env-file-if-exists=../../.env` (`V:apps/api/package.json`).

**Copy as-is.** Add the variables for Resend, R2 and Sentry, and the static directory (section 8).

## 5. `createTestApp`, `createRealApp` and the behaviour suites

**How VArda does it**

- **`createTestApp({ as, overrides })`** (`V:apps/api/src/testing.ts`) builds `createApp` with every context's in-memory fakes plus a fake `Auth`, and returns:
  - `client`: a typed `ContractRouterClient<Contract>` over `RPCLink` whose `fetch` is `app.fetch`;
  - `fakes`;
  - `app`.

  The fake `Auth` signs every request in as `as`, or nobody. Sharing `overrides: { shared: fakes.shared, … }` between two test apps gives two people on the same data (`V:apps/api/src/app.test.ts`).
- **`createRealApp({ devMenu })`** (`V:apps/api/src/real-app.ts`) is the adapter-suite counterpart. It runs the real adapters against the migrated test database and returns `getAuth`, `postAuth` and `clientFor(signedInResponse)`, which forwards the session cookie. The single auth adapter test signs up and signs in through the real Better Auth (`V:apps/api/src/auth/auth.adapters.test.ts`).
- **Behaviour suites.** Each port has a suite, `describeX(name, setup)`, exported from `./testing` (`V:packages/shared/src/testing/persons.ts`). It runs against the fake in the context's `fakes.test.ts` and against Postgres in `apps/api/src/<context>.adapters.test.ts`, with about one case per method. Cases isolate themselves with fresh IDs instead of truncating tables.
- **Two Vitest configs.**
  - `vitest.config.ts` excludes `*.adapters.test.ts`.
  - `vitest.adapters.config.ts` loads the root `.env`, requires `TEST_DATABASE_URL`, refuses it if it equals `DATABASE_URL`, overwrites `DATABASE_URL`, and runs `adapters.global-setup.ts`, which executes `migrate.ts`.
- **CI.** Three jobs: `check` (Biome, vocabulary, depcruise, `i18n:compile`, typecheck, test, build), `adapters` and `e2e`, each with a Postgres service (`V:.github/workflows/ci.yml`).

**Copy as-is.** This matches our [TESTING_STANDARDS](../TESTING_STANDARDS.md) word for word. The only change is the `as` option: it should take a Parent and an optional active Player (and admin), mirroring the new per-request context.

## 6. Lingui

**How VArda does it**

- **Config.** `V:apps/web/lingui.config.ts` has `sourceLocale: 'en'`, `locales: ['en', 'is']`, `fallbackLocales: false`, and catalogs in `src/locales/{locale}.po`.
- **Compile.** `@lingui/vite-plugin` runs with `{ macroTransform: true, failOnMissing: true }`, so there is no Babel (`V:apps/web/vite.config.ts`). `i18n:compile` is `lingui compile --strict`, which is part of `pnpm check` and CI. `src/i18n/po.d.ts` types `*.po` imports.
- **Language choice.** `activateBrowserLanguage()` uses `pickLanguage(navigator.languages)`, which returns the first of `is`/`en` and **falls back to `en`**. It sets `<html lang>`, and the comment says "No picker and no stored preference" (`V:apps/web/src/i18n/i18n.ts`, `V:apps/web/src/i18n/pick-language.ts`). Lingui is version 6.12.0.

**Copy as-is:** the config, the Vite plugin options, the strict compile in `check`, `po.d.ts`, and adding `i18n:compile` to the root `check` script (ours lacks it today).

**VArda-specific / new:**

- **Default language.** The fallback must be Icelandic, not English.
- **Picker.** A picker and a stored choice are new. Where the choice is stored (localStorage, or the Parent's account so it follows them across devices) is open.
- **Exercise content.** Translating Exercise content is data, not Lingui. The "Icelandic as the fallback" rule for content lives in `library`, not in the web catalogs.

## 7. TanStack Router and Query with oRPC

**How VArda does it**

- **Client.** `V:apps/web/src/lib/orpc.ts`: `RPCLink({ url: `${window.location.origin}/rpc` })` → `createORPCClient` → `createTanstackQueryUtils(client)` from `@orpc/tanstack-query`.
- **Router setup.** `main.tsx` creates one `QueryClient`, passes it as router context, uses `defaultPreload: 'intent'`, and wraps the app in `I18nProvider` and `QueryClientProvider`.
- **Who is signed in.**
  - The root route is `createRootRouteWithContext<{ queryClient }>()`.
  - A pathless `_signed-in` layout's `beforeLoad` calls `signedInPerson(queryClient)`. That function fetches `orpc.shared.persons.me.queryOptions()` with `staleTime: Infinity` and maps the typed `UNAUTHORIZED` error to `null`; on `null` the layout redirects to `/sign-in?redirect=…` (`V:apps/web/src/lib/me.ts`, `V:apps/web/src/routes/_signed-in.tsx`).
  - The cache is cleared on sign in or out.
- **Routes.** File-based, from `@tanstack/router-plugin/vite` with `autoCodeSplitting`.
- **Dev menu.** The web side is lazy-loaded behind `import.meta.env.DEV`.

**Copy as-is.**

**New:**

- **Layouts per audience.** Use more than one pathless layout: `_parent`, `_player` (Player Mode) and `_admin`, each guarding on the `me` answer.
- **Offline Session Runs** (PWA, sync afterwards). Nothing in VArda covers them; they need their own research.

## 8. How the API serves the SPA

**VArda doesn't.**

- **No static serving.** `app.ts` mounts only `/health`, `/api/auth/*` and `/rpc/*`, and nothing in `apps/api` serves static files.
- **Hosting.** VArda's ADR 0006 says "the web app is static files on a CDN".
- **Development and end-to-end tests.** Same-origin comes from Vite's dev and preview proxy (`V:apps/web/vite.config.ts`). The Playwright config starts `migrate && seed && main` for the API and the Vite **dev** server for the web, so the dev menu is present (`V:apps/e2e/playwright.config.ts`).
- **Deployment.** There is no deploy workflow or Dockerfile.

**For Þjálfurinn (new work, per our ADR 0005):**

- **Serving.** After the `/health`, `/api/auth/*` and `/rpc/*` routes, add `serveStatic` from `@hono/node-server/serve-static` with `root` pointing at `apps/web/dist`. Paths resolve against `process.cwd()`, so build the root from `import.meta.url` ([Hono Node.js docs](https://hono.dev/docs/getting-started/nodejs)). Then add a fallback that returns `index.html` for client-side routes. The Hono docs show no SPA fallback pattern, so write it by hand, and make sure it never swallows `/rpc` or `/api/auth`.
- **Origin.** `BETTER_AUTH_URL` becomes the single production origin (`https://thjalfurinn.saethor.is`). In development it stays the Vite origin with the proxy, as VArda does.
- **The rest of hosting is new work too:** PWA service worker caching, cache headers, the Railway deploy, and running migrations before traffic.

## What's already in this repo

The scaffold commit already carries VArda's config with Þjálfurinn's names:

- `packages/config/tsconfig.base.json` is identical apart from names.
- `.dependency-cruiser.cjs` differs only in context names, `resend` instead of `pg-boss` in the I/O list, and comments.
- `.env.example`, `docker/postgres-init`, `biome.json` and the root scripts are in place.

`apps/api` and `apps/web` are empty, so sections 1 to 8 are the next things to port. The root `check` script still lacks VArda's `pnpm i18n:compile` step.

## Open questions this raises

- Where is the active Player stored: as a field on Better Auth's session, or in a `family` table keyed by session ID?
- How is the passkey step-up for leaving Player Mode done with Better Auth's passkey plugin?
- Where is the chosen language stored: in the browser only, or on the Parent's account?
- Should the Drill library be a seed or a content import that also runs in production?
- How are Session Runs cached offline and synced (service worker / PWA)? Nothing in VArda covers this.
