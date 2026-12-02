# Skill Points are awarded once, when a Session Run is recorded, in the order runs are recorded

When the server records a **Session Run**, it derives that run's **Skill Points** from its facts (ADR 0006) and stores the award per **Skill**, separately from the run's facts. The award is never recomputed. The **Daily Cap** is shared by a **Day's** runs in the order the server records them, and by **Exercises** in run order within a run. When the cap runs out partway through an **Exercise**, the room left is split evenly across its **Skills**. If that ever leaves a remainder, the first listed **Skill** gets it.

The rule numbers are 12 × Difficulty factor (Beginner 1, Intermediate 2, Advanced 3) × Intensity multiplier (Létt 1, Miðlungs 1.5, Erfitt 2), with a Daily Cap of 300. They can be tuned, and tuning affects only runs recorded afterwards.

## Considered Options

- **Recompute points from the stored facts whenever they're needed**: rejected. Tuning a number or editing an **Exercise** would silently change points a **Player** has already seen, and maybe their **Tier**.
- **Share the cap in the order runs started**: rejected. A run that syncs late from an offline tablet would take room from a run already recorded, and that run's stored points would have to change.
- **Fill the cap in the order an Exercise lists its Skills** (the Artifact's rule): rejected. It shows "+0" on a **Skill** the **Player** just trained.

## Consequences

- If a morning run syncs after an afternoon run recorded from another device, the morning run gets what's left of the cap. That's rare, and accepted.
- Awards are always whole numbers: every amount is a multiple of 6, and so is the cap, so an even split across 1–3 **Skills** never needs rounding.
