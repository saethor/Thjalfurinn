# Built-in content lives in the repo and is synced on deploy, until the Admin page takes it over

The **Exercises** and built-in **Sessions** are typed files in `content/library/`, checked by `pnpm check`. On every deploy, a sync step in the pre-deploy command, run right after the migrations, upserts them by slug id into `library` in one transaction. The same sync seeds local dev and the e2e suite. While the repo owns this content, nothing else edits those rows. The glossary says the **Admin** curates the library, but there is no Admin page yet, and fixing a typo shouldn't mean writing SQL by hand. The Admin page's own wayfinder map moves ownership to the database, switches the sync off and records the change in a new ADR.

The sync fails the deploy, and so leaves the running version in place, when:

- an **Exercise** id in the database is missing from the files. **Exercises** are only ever marked `retired: true` (ADR 0009).
- a **Session** uses a **Retired** or unknown **Exercise**, has fewer than 1 or more than 12 **Exercises**, or has the same **Exercise** twice in a row.
- no built-in **Session** has the Byrjandi **Difficulty**, which would leave a new **Player** nothing to open.
- an **Exercise**'s animation key (`exercises/<id>.<hash>.riv`, ADR 0022) is missing from R2. The owner uploads the `.riv` before merging the PR that points at it, and old keys stay for tablets that cached them.

Removing a built-in **Session**'s file deletes the **Session**. Runs keep its id and read "no longer exists" (ADR 0009).

## Considered Options

- **Seed once, then the database owns the rows**: rejected. With no Admin page, every content fix would be manual SQL in production.
- **The repo owns built-in content forever**: rejected. It contradicts the **Admin** curating the library, and it would make the Admin page a PR generator.

## Consequences

- Until the cutover, a content change is a PR and a deploy.
- An edit to an **Exercise**'s **Difficulty** or **Skills** changes how runs synced after that deploy are scored (ADR 0009).
