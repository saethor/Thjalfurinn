# Session Runs record facts; the server derives completion and points

A **Session Run** is sent from the device and stored as raw facts only: a device-made ID, the **Player**, the **Session** it came from (empty if that **Session** is later deleted), the **Intensity**, the ordered **Exercises** with each one's planned and actually done work seconds, the instants it started and ended, and the IANA time zone. It stores no "completed" flag and no **Skill Points**. From those facts the server derives which **Exercises** were completed, whether the run counted as completed, and the **Skill Points** earned.

The game rules then live in one place, on the server, and can't be bent by the web app, which never sends a verdict. A run's facts never change once stored, and neither do the points they earned, even if an **Exercise's** **Difficulty** or **Skills** are edited later.

## Considered Options

- **The web app sends completed flags or points**: rejected. It would repeat the game rules in the web app, and a tampered or outdated client could award points.
- **Store the full pause and skip event log**: rejected. The work seconds done per **Exercise** are all the rules need, and whether a run was finished or stopped can be read from them.

## Consequences

- A run with no completed **Exercise** is dropped on the device and never sent.
- An offline scoring screen can't show **Skill Points** until the run has synced.
