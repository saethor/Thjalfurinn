# Four audiences, and awards catch up from the recorded sequence

Every contract procedure has one of four audiences, checked on the server in its middleware:

- **Parent**: a signed-in **Parent** with no active **Player**. Closed in **Player Mode** (ADR 0004).
- **Player**: a session in **Player Mode**. The **Player** comes only from the session.
- **Admin**: a **Parent** with the `admin` role. The skeleton has no Admin procedures.
- **Family**: the **Parent's** session, in **Player Mode** or not. Any **Player** id it receives must belong to that **Parent**, which the use case checks through `family`'s "Players of a Parent" reader.

Family exists because some calls must work either way: recording a **Session Run** for any of the **Parent's** **Players** (ADR 0012), reading which mode the device is in (the active **Player** is a server-only session field), listing the **Parent's** **Players**, and entering **Player Mode** (from the **Parent** home or as Switch Player, ADR 0011). Family procedures return only the **Players'** names and shirt numbers, never their progress, so siblings see each other on the Switch Player picker and nothing more. Sign-up, sign-in, passkeys, sign-out and the ways out of **Player Mode** are Better Auth endpoints, not contract procedures.

Recording a run commits it in `training` with a recorded sequence number, and then `apps/api` asks `progress` to award that **Player's** pending runs. `progress` reads the runs recorded after its last award through `training`'s reader, in sequence order, which is the order ADR 0007 shares the **Daily Cap** in. It awards each one once. The same catch-up runs before every `progress` read. A crash between the two transactions (ADR 0003 keeps them in separate contexts) heals on the next call.

## Considered Options

- **Separate procedures per audience** (`enterPlayerMode` for the **Parent**, `switchPlayer` for the **Player**, and so on): rejected. It doubles the contract for calls whose rule is the same: "one of this **Parent's** **Players**".
- **Only the active Player's runs may be recorded**: rejected in ADR 0012.
- **An outbox table or queue between `training` and `progress`**: rejected. One process does both steps, and catching up on read already covers a lost step.
- **Compute awards on read**: rejected by ADR 0007.

## Consequences

- A **Player** in **Player Mode** can see their siblings' names and numbers. That's the one exception to "nothing about one Player reaches another".
- A run's points can be pending for a moment after it's recorded. The scoring screen polls `runResult` until the award is there.
