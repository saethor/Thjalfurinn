# Testing standards

The worked examples behind the testing rules in [`CODING_STANDARDS.md`](../CODING_STANDARDS.md). Read those first: behaviour through public interfaces, and fakes at ports, never mocks. Everything here is how they look in practice.

## What earns a test its place

The rule: a test must be able to fail for a plausible real bug in behaviour a Parent, Player or caller observes.

Worth a test:

- **The game rules**: Skill Points per Exercise, the Daily Cap, Skill Ratings, the Overall Rating, Tiers, unlocking Difficulties, the Weekly Goal. These are the heart of the app and easy to break without noticing.
- **Access**: each audience is refused where it should be, for example:
  - a Parent cannot read or change another family's Player;
  - a Player in Player Mode cannot call a Parent or Admin procedure;
  - a Player's photo is not served to anyone outside their family.
- **Data integrity**, for example:
  - Skill Points are calculated from Session Runs, so a Session Run sent twice counts once;
  - a Session Run that synced a day late counts against the Daily Cap of the day it happened;
  - a Session Run survives its Session being deleted.
- **Regressions** for a real past bug (a test from a `fix:` commit stays), and convention tests.

Not worth a test:

- **Tautologies**: a fake returning what it was given, a restated constant, config or lookup table, a snapshot of static markup, a type being a type.
- **Implementation details**: call counts, call order, private helpers or internal state shape. Anything that breaks on a harmless refactor.
- **Near-duplicates**: the same rule at the same seam with another literal.
- **Glue**: a pass-through, a one-line mapping, a handler that parses and delegates. Test what it delegates to.
- **Someone else's code**: that Zod parses, React renders, Drizzle inserts or Rive plays.

Prefer one test at the right seam over the same rule re-checked through the use case, the contract and the screen. For front-end logic the right seam is a pure reducer driven by events, not a rendered component.

## The three suites

1. **`pnpm test`**, run constantly. Each context's `domain` and `application` code with the in-memory fakes from its `./testing` subpath, and the context's part of the contract tested in-process through `createRouterClient(createXRouter(fakes), { context })`, with no Hono and no `apps/api`. Never touches Postgres, the network or the filesystem. `apps/api` tests only check how the app is put together, through `createTestApp`.
2. **`pnpm test:adapters`**, run in CI. Each port's behaviour suite (exported from `./testing`) run against Postgres, so a fake can't drift from its real adapter. Postgres here, and in the end-to-end flows, is `TEST_DATABASE_URL` (`thjalfurinn_test` locally), never the database `pnpm dev` uses. Kept to an absolute minimum: about one case per port method, showing the real adapter agrees with its fake. Edge cases are tested through the fakes in the default suite, never here.
3. **Playwright end-to-end flows**, run in CI. A handful only: a Parent signs in and creates a Player; a Player enters Player Mode, finishes a Session Run and sees the points on the scoring screen. The Session Run flow is the only runtime test across contexts.

Component tests are rare and test only the wiring: which key, click or blur dispatches what, and browser-only behaviour a function can't reproduce (focus order, keyboard handling, effect lifecycle). If the behaviour can be pulled into a reducer or a plain function, do that and test it directly.

## Good tests

Exercise real code paths through the public interface: the contract client, a use case or a pure function. They describe _what_ the system does, not _how_. Set up through the client too.

```typescript
// GOOD: a game rule as a pure function, named after what a Player sees
it('stops earning Skill Points at the Daily Cap', () => {
  const runs = [runOn(monday, { exercises: tenAdvancedAtErfitt })];

  expect(skillPointsEarnedOn(monday, runs).total).toBe(DAILY_CAP);
});

// GOOD: access through the contract
it('refuses a Parent reading another family’s Player', async () => {
  const { client } = familyTestClient({ as: otherParent });

  await expect(client.players.get({ id: player.id })).rejects.toThrow(NotYourPlayer);
});
```

- Test behaviour Parents, Players or callers care about.
- Use the public interface only.
- Survive internal refactors.
- One logical assertion per test.

## Bad tests

```typescript
// BAD: mocks a module and asserts HOW, not WHAT
vi.mock('../adapters/database/session-runs.ts');
it('finishSessionRun saves the run', async () => {
  await finishSessionRun(adapters, run);
  expect(saveRun).toHaveBeenCalledWith(run);
});

// BAD: verifies through the fake's internals when the contract can read it back
it('stores the run', async () => {
  await client.sessionRuns.finish(run);
  expect(fakes.sessionRuns.rows.get(run.id)).toBeDefined();
});

// BAD: restates a constant; the table IS the spec
it('Erfitt multiplies by 2', () => {
  expect(INTENSITY_MULTIPLIER.erfitt).toBe(2);
});
```

Red flags:

- Mocking anything, or importing `vi`.
- Testing private functions.
- Asserting on call counts or the order of internal calls.
- A test that breaks on a refactor without a behaviour change.
- A test name that describes HOW, not WHAT.
- Verifying through a fake's internals or the database instead of the interface.
- Testing a trivial function where the test just mirrors the code.

## Ports are named after their questions

A port belongs to the context that asks, is named after what it asks, and has one method per question with one return shape: `progress`'s `SessionRuns.ofPlayer(player)`, not a generic `SessionRuns.query(filter)`. Its fake is then a few lines with no conditional logic in test setup, and its behaviour suite is short.

## TDD workflow: vertical slices

Write one test, make it pass, then write the next. Writing every test first produces tests that verify _imagined_ behaviour and are insensitive to real changes.

```
RED→GREEN: test1→impl1
RED→GREEN: test2→impl2
RED→GREEN: test3→impl3
```

Each test responds to what you learned from the previous cycle. Get to GREEN before you refactor.
