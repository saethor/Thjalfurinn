# Difficulties unlock by Days with a completed Session Run, derived on read

A **Player** unlocks Miðstig, then Framhald, by training on enough different **Days**. The count is the **Player's** **Days** with at least one completed **Session Run**: any **Session**, any **Exercise** **Difficulty**, at most one per **Day**, each run on its own **Day**. It is one count per **Player**, not per **Skill**, kept from their first **Day**. Miðstig opens at 3 **Days** and Framhald at 10. The numbers live in `progress`'s game rules next to the **Daily Cap** and the **Tier** thresholds.

Like ratings ([ADR 0008](./0008-ratings-and-tiers-are-derived-and-never-go-down.md)), an unlock earned by training is never stored: it is calculated from the recorded runs whenever it's read. Runs are never deleted, so an unlock can't be lost. The thresholds may be tuned only if no **Player** loses a **Difficulty** they already have open. Before launch, they can be tuned freely.

Runs recorded before locking shipped count like any other. Nothing a **Player** used while every **Difficulty** was open stays open unless they earned it or their **Parent** opens it.

## Considered Options

- **Unlock by Tier or by total Skill Points**: rejected. Unlocking would move whenever the **Daily Cap**, points or **Tier** thresholds were tuned, and points are not a goal a child can read. "Two more **Days**" is.
- **Count completed Session Runs, not Days**: rejected. An excited afternoon of four runs could open Framhald before Miðstig had been tried on a second **Day**. Counting **Days** follows the habit, the same rhythm as the **Weekly Goal**.
- **Count only runs at the Difficulty below**: rejected. It needs a **Session** to have a **Difficulty**, and only 3 of the first 28 **Drills** are Byrjandi.
- **Per Skill**: rejected. A **Session** mixes **Skills** and is locked as a whole.
- **Store the unlock when a run crosses a threshold**: rejected for training unlocks. It is one more thing to keep consistent with the runs. A **Parent's** unlock by hand is a separate decision.
