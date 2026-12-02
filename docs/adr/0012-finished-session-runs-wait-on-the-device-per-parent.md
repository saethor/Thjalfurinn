# Finished Session Runs wait on the device per Parent, and any of that Parent's Players' runs may be sent

A **Session Run** can finish with no wifi, so the device keeps each finished run in an outbox until the server has it. The outbox is tagged with the **Parent** who was signed in. The server accepts a run for **any Player of the signed-in Parent**, not only the active **Player** in **Player Mode**. It is idempotent on the run's device-made ID. Without this, a run would be stranded whenever the device switched **Player**, left **Player Mode**, or was signed out before the run was sent. A run is only ever sent under the **Parent** whose **Player** made it.

Before the run is sent, the scoring screen shows which **Exercises** were completed but no **Skill Points**, **Skill Ratings** or **Tier**. It updates in place once the run is sent. The game rules stay on the server ([ADR 0006](./0006-session-runs-record-facts-not-verdicts.md)).

## Considered Options

- **Only the active Player may send runs**: rejected. After Switch Player, the previous **Player's** waiting run could only be sent by switching back.
- **Discard the outbox on sign-out**: rejected. A child's training would vanish because an adult signed out at the wrong moment. Signing out warns instead, and the outbox is sent the next time that **Parent** signs in on the device.
- **Move the game rules into a package the web app imports, so points show offline**: rejected. It would break the single place the rules live, for a few seconds of waiting.

## Consequences

- The run-recording contract only changes additively, so a tab still on the previous version can send its runs to a newer server. Runs naming since-retired **Exercises** are still accepted.
- A run the server rejects (not a network failure) is kept, marked failed, reported to Sentry, and no longer retried. The **Parent** home says so.
- Parent sessions are long and rolling, so a session rarely expires while a run waits.
