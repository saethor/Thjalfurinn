# Exercises are retired, never deleted, and Session Runs refer to them by id

A **Session Run** stores only the ids of its **Exercises** (ADR 0006). When the server records it, it reads each **Exercise's** **Difficulty** and **Skills** from `library` through a published reader, and the **Skill Points** derived from them are then frozen in the award (ADR 0007). So an **Exercise** a run refers to must stay readable: the **Admin** can **retire** an **Exercise** but never delete it. A retired **Exercise** is hidden from the library and can't be added to a **Session**, and it can't be retired while any **Session** still uses it. The reader returns retired **Exercises** too.

When a run is recorded, a retired **Exercise** in it is scored normally, since the run may predate the retirement. An id that never existed rejects the whole run.

A run refers to its **Session** by id with no foreign key. If the **Session** is deleted, the id stays, and anything that reads it gets "no longer exists". The stored run never changes.

## Considered Options

- **Snapshot the Exercise's Difficulty, Skills and name into each run**: rejected. The award already freezes the points, so the snapshot would only duplicate them, and it adds a second copy of library content to every run.
- **Versioned Exercises, with runs pointing at a version**: rejected. It's heavy machinery for a library with one **Admin**, and it protects nothing the award doesn't already protect.

## Consequences

- A run done offline before the **Admin** edits an **Exercise**'s **Difficulty** or **Skills**, and synced after, is scored under the new values. That's rare, and accepted.
- A run's history shows an **Exercise's** current name and content, not what they were on the day.
- The **Admin** page has to take an **Exercise** out of every **Session** before retiring it.
