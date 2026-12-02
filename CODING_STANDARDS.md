# Coding standards

The rules a human or an agent holds in their head while writing and reviewing code here. Each rule's essence is here; the longer reasoning lives in the ADR or doc it links. Every rule says what enforces it, or "Review only" when nothing mechanical can. A mechanical rule is an error from the first commit: there are no allowlists or ratchets.

Adapted from [VArda](https://github.com/saethor/VArda)'s standards ([ADR 0003](./docs/adr/0003-varda-stack-and-four-contexts.md)).

## Vocabulary

### Code speaks the glossary

Code, the contract, the database and tests use the canonical English terms from [`GLOSSARY.md`](./GLOSSARY.md). The child is a **Player**, the signed-in adult a **Parent** (or **Admin**); "user" appears only inside the auth adapter. A library item is an **Exercise** (a **Drill** or a **Fitness Exercise**), never a "workout"; an ordered list of them is a **Session**, never a "playlist". How hard an Exercise is, is its **Difficulty**; leveling up is reaching a **Tier**. The UI translates these terms into Icelandic; the code never uses the Icelandic words as identifiers. A concept the glossary lacks gets its term there first, then in code.

Enforced by `scripts/check-vocabulary.sh` for `user`, `kid`, `workout`, `playlist` and `avatar`; review for the rest.

## Architecture

The boundaries decided in [ADR 0003](./docs/adr/0003-varda-stack-and-four-contexts.md), in one line each:

- **Layers point inwards**: `domain` ← `application` ← `adapters`. Enforced by dependency-cruiser (`domain-is-innermost`, `application-does-not-import-adapters`).
- **Only adapters do I/O**: no database, HTTP, storage, email or Node built-in in `domain` or `application`. Enforced by dependency-cruiser (`no-io-packages-in-domain-or-application`, `no-node-builtins-in-domain-or-application`).
- **Contexts never import each other; each imports only `shared`.** Enforced by dependency-cruiser (`context-imports-only-shared`, `shared-imports-no-context`).
- **One context reads another through published readers**: the read context exports a neutral read model from `index.ts`; the reading context defines narrow ports named after its own questions and maps the model in its own adapter; `apps/api` only connects them. `progress` reads **Session Runs** this way and never writes to `training`. Review only.
- **Adapter folders are named by role** (`adapters/database/`, `adapters/storage/`, `adapters/email/`, `adapters/rpc/`), never by technology. Review only.
- **`apps/web` imports only contracts and `@thjalfurinn/ui`**, never server code, not even types. Enforced by dependency-cruiser (`web-imports-only-contracts-and-ui`).
- **The contract is implemented in `adapters/rpc`**, the only layer that imports `@orpc/server`. A context's `index.ts` exports only its router factory, its adapter factory, its `XAdapters` type and its published readers. Enforced by dependency-cruiser for `domain` and `application`; review for the rest.
- **Fakes, `createTestApp` and `createRealApp` are for tests only.** Enforced by dependency-cruiser (`testing-code-only-in-tests`).

## Players and privacy

Players are children. These rules exist because a mistake here is not a bug report, it is a child's data in the wrong hands ([ADR 0001](./docs/adr/0001-parent-owned-player-accounts.md), [ADR 0004](./docs/adr/0004-player-mode-lives-in-the-parent-session.md)).

### Every procedure says who may call it

Each procedure in the contract is declared for exactly one of four audiences ([ADR 0016](./docs/adr/0016-four-audiences-and-awards-catch-up.md)): a **Parent** with no active **Player** (acting for their own **Players**), a **Player** in **Player Mode**, the **Admin**, or **Family** (the **Parent's** session, in **Player Mode** or not). The check runs on the server, in the procedure's middleware, against the session; the web app hiding a button is never the check. A **Player** procedure resolves the **Player** only from the session's **Player Mode**, never from an ID the client sends. A **Parent** or **Family** procedure that takes a **Player** ID checks that it belongs to the session's **Parent**.

Review only; each audience's refusal is covered by a test (see [`TESTING_STANDARDS.md`](./docs/TESTING_STANDARDS.md)).

### Nothing about one Player reaches another

No procedure returns another family's **Players**, and nothing a **Player** can call returns anything about any other **Player**, with one exception: **Family** procedures return the same **Parent's** **Players'** names and shirt numbers, for the Switch Player picker, and never their progress or photo. There are no friend lists, leaderboards or shared views.

Review only.

### Photos are never public

A **Player Card** photo is stored privately and served only through the API after an access check. Exercise animations are not personal data and may be served publicly.

Review only.

### No personal data in logs or error reports

Logs and Sentry events carry internal IDs only: no names, emails, photos or PINs. PINs are stored hashed and compared in constant time.

Review only.

## Configuration and data

### Only entry points read the environment

`apps/api/src/main.ts` is the only code that reads `process.env` and opens connections. It reads every variable the process needs at startup and stops, naming the variable, if one is missing, before any work starts. Everything else receives configuration and connections through its adapters. The standalone commands (`migrate.ts`, `seed.ts`) are entry points too, under the same rule.

Review only.

### A context reads only its own schema

Each context owns its Postgres schema. No context reads or writes another's tables, and there are no foreign keys between schemas: a cross-context reference is an identity, and the reader must handle "not found".

Review only.

### Transactions stay inside one context

A transaction never spans two contexts: a use case touching both must tolerate one side committing without the other.

Review only.

### Time and IDs come from ports

`domain` and `application` code never call `new Date()`, `Date.now()`, `crypto.randomUUID()` or `Math.random()`. Time comes from the `clock` adapter and IDs (UUIDv7) from the `ids` adapter, so a test controls both without faking timers. The Daily Cap and the Weekly Goal depend on what "today" is; they get the instant from the clock, never from the machine.

Enforced by dependency-cruiser for `crypto` (a Node built-in); review for `Date` and `Math.random`.

## Session Runs

### A Session Run is never written to

A **Session Run** is recorded once, when it ends, and never changed. Everything in `progress` (**Skill Points**, **Skill Ratings**, **Tier**, unlocked **Difficulties**, the **Weekly Goal**) is calculated from Session Runs and the rules, so a fix to a rule recalculates correctly instead of leaving stored numbers wrong ([ADR 0003](./docs/adr/0003-varda-stack-and-four-contexts.md)).

Review only.

### A Session Run can arrive late and twice

A Session Run can finish offline and sync later. Its ID is made on the device, so sending it again is a no-op, and it carries the instant it actually happened and the device's IANA time zone. Its **Day** is the local date of that instant in that zone, and the Daily Cap and Weekly Goal count it on that **Day**, never on the day it arrived or in the server's zone. A day is never computed with the server's local time or a fixed offset.

Review only.

### The run-recording contract only grows

A finished Session Run can wait on a device through a deploy, and an old tab sends it in the old shape. So `training.recordRun`'s input changes only additively (expand, then contract once no device can still hold the old shape), and a run naming a since-Retired **Exercise** is still accepted ([ADR 0012](./docs/adr/0012-finished-session-runs-wait-on-the-device-per-parent.md)).

Review only.

### The game rules are pure functions

Points, the Daily Cap, ratings, Tiers and unlocking live in `progress`'s `domain` as pure functions of Session Runs and time. Their numbers (12 points per Difficulty step, the Intensity multipliers, the cap of 300, the Tier thresholds, the unlock counts) are named constants in one place, never repeated in the web app.

Review only.

## Control flow

### A switch over a union names every member

A `switch` on a union type lists every member as its own `case`, even the ones that share a branch. A `default` that quietly absorbs the leftover members also absorbs the member someone adds next month: a new Difficulty or Intensity would silently get another's points. With every case named, adding a member fails the lint until each switch says what to do with it.

Enforced by Biome (`useExhaustiveSwitchCases` with `requireExplicitCase`).

### Functions stay simple

No function has a cognitive complexity over 15. Over the limit, split it: extract named helpers, or move the decision into a reducer.

Enforced by Biome (`noExcessiveCognitiveComplexity`).

### Lint suppressions give a reason

A `biome-ignore` comment says why the rule is wrong here. It is never used for `noExcessiveCognitiveComplexity` (split the function) or `noExplicitAny` (cast once at the boundary into a named type).

Enforced by Biome (a suppression needs a reason); review for which rules.

## Errors

### Domain errors are thrown, and translated at the edge

A use case signals an expected failure by throwing a domain error: a subclass of `Error` named in the domain's words (`PlayerNotFound`, `NotYourPlayer`, `DifficultyLocked`), never a string, a plain object or an oRPC error. `adapters/rpc` maps each domain error to the typed error the procedure declares in its contract, so domain code never imports oRPC and the web app gets typed failures; anything it does not recognise becomes a 500. A new domain error a procedure can raise is added to that procedure's contract.

Enforced by Biome (`useThrowOnlyError`); review for the rest.

### Every promise is awaited, handled or marked void

A promise nobody awaits loses its rejection. Await it, or `.catch` it where it is made. When fire-and-forget really is the intent, write `void promise` with a comment saying why nothing waits on it. Do not hand an async function to a slot that expects a `void` callback (an event listener, `forEach`).

Enforced by Biome (`noFloatingPromises`, `noMisusedPromises`).

## Function signatures

Optional parameters and properties are scrutinised extremely carefully. They are a huge source of bugs by omission: a caller that forgets one compiles and does the wrong thing. Prefer a required parameter, or a union that makes the caller choose. `exactOptionalPropertyTypes` is on, so `undefined` is never a stand-in for "absent".

Review only.

## Types

### Every `any` is a leak

Write the type you mean: a known shape gets a named type; an unknown one gets `unknown` and is narrowed (or parsed with Zod); one that varies by caller gets a generic **constrained** to the real thing. An `any` is acceptable only when a third-party type is genuinely `any` at the boundary: cast once in the adapter into a named type and keep it out of exported signatures.

Enforced by Biome (`noExplicitAny`).

## Front end

### Server data lives in TanStack Query

Data from the API is read only through oRPC's TanStack Query utilities, never copied into `useState`. Optimistic UI comes from the mutation's `variables` (or `onMutate` and the cache). When a mutation's last job is to navigate, navigate in its `onSuccess`, never from a `useEffect` watching its result.

Review only.

### Shareable state lives in the URL

Anything a person could bookmark or send (a Collection, a filter by Skill or Difficulty) is a search param validated by the route's `validateSearch` (Zod), not `useState`.

Review only.

### Decisions live in reducers

Client-only state with real logic lives in one pure reducer per surface: events are facts (what happened), and tests drive the reducer with event sequences instead of rendering. The **Session Run** player (work, rest, pause, skip, finish) is the prime example. A plain toggle may use `useState`. A `useEffect` never makes a decision; it only synchronises with something outside React (a timer, Rive, the network).

Review only.

### Filters stay in sync with the entity

When an entity gains a field that changes what it "is" (a new Skill, a new kind of Exercise, a locked Difficulty), every filter, count and badge that surfaces that concept takes it into account in the same change.

Review only.

### Readable from three metres

The **Session Run** screens are used by a Player standing back from a tablet with a ball. Their timer, Exercise name and animation stay legible at that distance; nothing there needs a tap to read.

Review only.

## Units and display

### Seconds and integers inside, formatted only for display

Durations are whole seconds; points and ratings are integers. Every value shown to a person goes through the one set of formatters in `@thjalfurinn/ui`; no component hand-rolls `% 60` and `padStart`.

Review only.

### No person-facing string literals in components

The UI ships in Icelandic (the default) and English. Every string a person reads comes from the Lingui catalogue, keyed by its English source text; a component never contains a person-facing literal, and `lingui compile --strict` fails the build when a translation is missing. **Exercise** content (names, steps, "why" texts) is data, not catalogue text: it is translated in the Admin page and falls back to Icelandic.

Enforced by `lingui compile --strict` for missing translations; review for literals.

## Interface design

### Deep modules

Prefer deep modules: small interface, deep implementation. Avoid shallow modules: large interfaces with many methods that just pass through to a thin implementation. A use case that only reshapes domain data is a pass-through and shouldn't exist.

### Design for testability

1. **Depend on ports, don't create them.** A use case receives its repositories, readers, clock and ids through the context's `XAdapters`; only `apps/api` wires real ones.
2. **Name a port after its question**: one method per question with one return shape (`SessionRuns.ofPlayer(player)`, not a generic `query()`), so its fake is trivial.
3. **Return results, don't produce side effects** where a value will do.

## Testing

Tests verify behaviour through public interfaces, not implementation details.

**Fake at ports.** Use the context's in-memory fakes from its `./testing` subpath; every fake is held to its real adapter by a shared behaviour suite. Never mock a module or your own code: `vi` (`vi.mock`, `vi.fn`, fake timers) is not imported; a clock or an ID is a port. The default suite (`pnpm test`) never touches the database, the network or the filesystem.

Every test must be able to fail for a plausible real bug a Parent, Player or caller would see; if you can't name the bug, don't write it. For what earns a place, the three suites, worked examples and TDD, read [`TESTING_STANDARDS.md`](./docs/TESTING_STANDARDS.md).

Enforced by Biome (`noRestrictedImports` on `vi` from `vitest`) and dependency-cruiser (`testing-code-only-in-tests`); review for the rest.
