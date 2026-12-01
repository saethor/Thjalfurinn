# Þjálfurinn

Read before changing code:

- [`GLOSSARY.md`](./GLOSSARY.md): the domain's words. Code uses them; a missing concept gets a term there first.
- [`CODING_STANDARDS.md`](./CODING_STANDARDS.md): the rules, and what enforces each.
- [`docs/TESTING_STANDARDS.md`](./docs/TESTING_STANDARDS.md): what earns a test, the three suites, no mocks.
- [`docs/adr/`](./docs/adr/): why things are the way they are. Don't undo a decision recorded there without a new ADR.

Run `pnpm check` before calling work done.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on `saethor/Thjalfurinn`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one root `GLOSSARY.md` and `docs/adr/`. See `docs/agents/domain.md`.
