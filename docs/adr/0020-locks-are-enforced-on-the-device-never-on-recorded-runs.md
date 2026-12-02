# Locks are enforced on the device, never on recorded Session Runs

A locked **Difficulty** is enforced only where a **Session Run** starts: the start screen won't start a **Session** that's locked for the **Player**. The server records every run it's sent, including one from a **Session** that's locked for that **Player**. That run earns **Skill Points** and counts as a **Day** like any other ([ADR 0006](./0006-session-runs-record-facts-not-verdicts.md), [ADR 0018](./0018-difficulties-unlock-by-days-trained-and-are-derived.md)). A run in progress is never cut off. If a **Parent** lowers their setting ([ADR 0019](./0019-a-parents-unlock-is-a-stored-setting-only-it-can-be-lowered.md)) during a run, the run carries on and the lock applies from the next start screen.

The device only ever works out a lock from what the server last said. The **Player** reads their open **Difficulties** from the server (the highest one open, their **Days** trained, and the **Days** the next one needs), and the device keeps the last answer per **Player** so the start screen works offline. A **Player** with nothing cached has only Byrjandi open. The device never predicts an unlock: a run that reaches the threshold offline opens the **Difficulty** only once the server has recorded it, just as its points wait ([ADR 0012](./0012-finished-session-runs-wait-on-the-device-per-parent.md)). The thresholds stay in `progress`'s game rules.

Two devices can't conflict, only lag. The unlock is derived from all recorded runs plus one stored setting, so the server has a single answer, and a stale device shows less than that answer until its next read. A run that syncs late counts on the **Day** it started, so recording order doesn't matter, unlike the **Daily Cap**.

The run result reports a **Difficulty** this run opened, worked out like a **Tier** change: open **Difficulties** with the runs recorded up to and including this one, against those before it. A **Parent's** unlock is never reported as opened by a run.

## Considered Options

- **The server rejects runs from locked Sessions**: rejected. A device's lock state can be stale (offline, or the **Parent** changed the setting mid-run), so a child's real training would be lost, and the outbox would no longer always be accepted.
- **Record the run but give it no points or no Day**: rejected. It brings a verdict back into stored facts, and it punishes the child for the device being stale.
- **The device predicts unlocks from its waiting runs**: rejected. It puts game rules in the web app, as ADR 0012 already rejected for points, and the device could open something the server then disagrees with.

## Consequences

- A tampered client can let a **Player** train a locked **Difficulty**, and that training counts. It's accepted: unlike points, a lock protects nothing worth cheating for.
- A tablet offline for days stays locked until it reconnects, even after training enough **Days**.
