# Skill Ratings, the Overall Rating and the Tier are derived on read, and tuning never lowers them

A **Player's** **Skill Ratings**, **Overall Rating** and **Tier** are never stored. Every time they're shown, they're calculated from the per-**Skill** awards stored when each **Session Run** was recorded (ADR 0007). Points only accumulate, so all three only ever go up. Changing the curve or the thresholds after launch is allowed only if it never lowers a rating or **Tier** any **Player** already has. Before launch, they can be tuned freely.

The rule numbers, all tunable:

- **Skill Rating**: `min(99, floor(100 × (1 − e^(−points / 1200))))`, where `points` is the **Player's** total **Skill Points** in that **Skill**. An untrained **Skill** shows 0, and a **Skill** reaches 99 at about 5,530 points. (The Artifact used 99×, which can never reach 99.)
- **Overall Rating**: the average of all six MVP **Skill Ratings**, with untrained **Skills** counting as 0, rounded to the nearest whole number (half rounds up).
- **Tier**, by total **Skill Points** across all **Skills**: Brons 0, Silfur 1,000, Gull 3,000, Platína 6,000, Demantur 10,000, Goðsögn 15,000. Most training Days reach the 300 Daily Cap, so Goðsögn takes about 50 training Days: about 17 weeks at 3 Days a week.

The scoring screen's changes are the before/after difference of this run's award: "+N" on a **Skill Rating** only when N > 0, and a **Tier** change only when the run crossed a threshold.

## Considered Options

- **Store ratings and the Tier when a run is recorded**: rejected. That's one more thing to keep consistent with the awards, and the awards already fix the history. Calculating on read is cheap: six sums.
- **Average only the trained Skills for the Overall Rating**: rejected. The first run in a new **Skill** would lower the Overall Rating, and progress must never be taken away.

## Consequences

- Adding a seventh **Skill** after the MVP would lower everyone's Overall Rating under this rule. Whoever adds it has to decide how to handle that.
