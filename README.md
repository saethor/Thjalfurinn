# Þjálfurinn

*Þjálfurinn* is a play on **þjálfari** (coach) and **álfur** (elf): an elf coach who helps children become better footballers.

A gamified football training app for children. Every exercise can be done indoors, in the living room. Each one is shown with a clear animation and a few simple steps. A child picks or gets a **Session**, trains through it on a timer, earns **Skill Points**, and watches their **Player Card** improve as their football skills grow.

> The vocabulary used here is defined in [GLOSSARY.md](./GLOSSARY.md). Key decisions are recorded in [docs/adr/](./docs/adr/).

## How it works

1. **Pick a Session.** A Session is an ordered list of Exercises run at one Intensity (*Létt*, *Miðlungs* or *Erfitt*), which sets the work and rest times. Sessions can be built-in, built by a Parent, or built by the Player themselves.
2. **Train.** During a **Session Run**, each Exercise plays its animation and steps for X seconds, followed by Y seconds of rest that previews the next Exercise. The Player can pause or skip. An Exercise counts as completed once at least half its time has passed.
3. **Score.** At the end, the scoring screen shows the Skill Points earned per Skill and any change in rating or Tier.

### Exercises

- Every **Exercise** must be doable in a living room.
- It is either a **Drill** (with a ball) or a **Fitness Exercise** (no ball: strength and power).
- It has one **Difficulty** (Beginner, Intermediate or Advanced) and trains one or more **Skills** (e.g. Boltastjórn, Rekjur, Gabb, Snerpa, Spyrnur, Vinstri, Styrkur, Kraftur).
- It has an animation, short steps, and a "why" text explaining how the Player's **Hero** uses it.
- Exercises can be grouped into **Collections**, such as a Hero's signature moves.

### Progress

- Completing an Exercise earns `12 × Difficulty × Intensity multiplier` **Skill Points** in each Skill it trains, up to a **Daily Cap** of 300.
- Skill Points become a 0–99 **Skill Rating** per Skill. Their average is the **Overall Rating**.
- Total Skill Points move the Player Card up a **Tier**: Brons → Silfur → Gull → Platína → Demantur → Goðsögn. This is what "leveling up" means.
- The **Player Card** is the Player's avatar: a photo uploaded by the Parent, framed by the Tier, with their number and ratings.
- Harder Difficulties are locked at first. They unlock by completing Session Runs, or a Parent can unlock them by hand.
- A Parent sets a **Weekly Goal** (days per week). There are no daily streaks.

### People

- **Player**: the child. Has no email or password. Switches into their profile with a PIN on a device a Parent has signed in on.
- **Parent**: signs in, creates and owns Player profiles, uploads the photo, sets the Weekly Goal, and builds Sessions. Anyone can sign up as a Parent (ADR 0010); invites later let two Parents share a Player.
- **Admin**: curates the Exercise library, Collections, Heroes and built-in Sessions through an Admin page.
- **Coach** *(after the MVP)*: builds Sessions for Players whose Parents have approved them.

Players never see each other. There are no friend lists and no leaderboards. See [ADR 0001](./docs/adr/0001-parent-owned-player-accounts.md).

## Scope

### MVP

- Parent sign-in, Parent-to-Parent invites, Player profiles with PIN switching
- Admin page for Exercises, Collections and built-in Sessions
- The existing Drill library (29 Drills), with new animations
- Sessions (built-in, Parent, Player) and Session Runs with timers and Intensity
- Skill Points, Daily Cap, Skill Ratings, Overall Rating, Tiers and the Player Card with photo
- Difficulty unlocking and the Weekly Goal
- Icelandic (primary) and English

### After the MVP

- Coach role
- Fitness Exercises and the Styrkur and Kraftur Skills
- Videos: Players record themselves and compare with the animation. Only the Player and their Parent can see them by default.
- Badges, Weekly Challenges and Records
- More Heroes (the MVP has only Yamal)
- The elf mascot

## Design principles

- **Indoors first.** If it can't be done in a living room, it's not an Exercise.
- **Readable from 3 metres.** Session Runs are designed for a tablet in landscape with the Player standing back with a ball. Everything else is designed for phones first.
- **Animations are 2D Rive animations** of one stylised figure built from reusable movements. See [ADR 0002](./docs/adr/0002-rive-for-exercise-animations.md).
- **Motivating, not pressuring.** Weekly goals instead of daily streaks, nothing to buy, and no comparison between children.
- **Multilingual from the start.** All UI text and Exercise content can be translated, with Icelandic as the fallback.

## Tech stack

Modelled on [VArda](https://github.com/saethor/VArda) ([ADR 0003](./docs/adr/0003-varda-stack-and-four-contexts.md)):

- **Monorepo:** pnpm + Turborepo, TypeScript throughout, Node 24
- **Web:** Vite + React SPA, TanStack Router, Query and Form, Tailwind v4 + shadcn, Rive for animations. It works offline in the browser: a Session Run can finish without wifi and syncs afterwards ([ADR 0012](./docs/adr/0012-finished-session-runs-wait-on-the-device-per-parent.md)).
- **API:** Hono + contract-first oRPC, Zod
- **Data:** Postgres via Drizzle, with one schema per context: `family`, `library`, `training`, `progress` (+ `shared`)
- **Auth:** Better Auth for Parents (magic link + passkeys, `admin` plugin). Players use Player Mode inside the Parent's session ([ADR 0004](./docs/adr/0004-player-mode-lives-in-the-parent-session.md)).
- **i18n:** Lingui with English source strings, Icelandic as the default locale, strict compile, and a language picker
- **Quality:** Biome, dependency-cruiser, a vocabulary check against the glossary, and Vitest (fakes / adapters) + Playwright
- **Hosting:** Player data stays in the EU/EEA ([ADR 0014](./docs/adr/0014-player-data-stays-in-the-eu-eea.md)). The app and Postgres run on Railway (Amsterdam), files on Cloudflare R2 (EU jurisdiction), email through Resend (sent from the EU, Parent data only) and errors in Sentry (EU). The site is `thjalfurinn.saethor.is`. Deploys run through GitHub Actions, and a Railway cron service sends an encrypted weekly `pg_dump` to R2. To set up the accounts, DNS and secrets, run `scripts/provision.sh`, which walks you through each step.

## Repository layout

```
apps/
  api/        Hono + oRPC server; wires contexts to adapters, owns Better Auth
  web/        Vite + React SPA (routes, sign-in, player-mode, session-run, i18n)
  e2e/        Playwright tests
packages/
  shared/     the kernel every context may use
  family/     Parents, Players, invites, Player Mode
  library/    Exercises, Skills, Collections, Heroes, built-in Sessions
  training/   Sessions and Session Runs
  progress/   Skill Points, ratings, Tiers, unlocking, Weekly Goal
  contract/   composes each context's contract.ts into one API contract
  ui/         shadcn components and the Tailwind theme
  config/     shared tsconfigs
```

Each context package is laid out as `src/{domain,application,adapters/<role>,testing}`, with `index.ts` (public to the API) and `contract.ts` (public to the web app). `.dependency-cruiser.cjs` enforces these boundaries.

```sh
pnpm install
pnpm db:up      # local Postgres (plus thjalfurinn_test) in Docker
pnpm db:migrate # every context's migrations
pnpm db:content # the built-in Exercises and Sessions from content/library/
pnpm check      # lint, boundaries, typecheck, tests
```

## Status and roadmap

1. ✅ Domain modeling: [GLOSSARY.md](./GLOSSARY.md), [docs/adr/](./docs/adr/)
2. ✅ Tech stack: see below and [ADRs 0003, 0004 and 0014](./docs/adr/)
3. ⏳ Design prototypes: Player Card, Session builder, Session Run, and one Drill animation
4. MVP build

The app replaces an earlier single-file Claude Artifact prototype, which is not part of this repo.
