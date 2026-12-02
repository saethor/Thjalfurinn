# Parents own Player accounts, and Players never see each other

Players are children (the first one is 8), but their progress, photo and Videos live on a server so they work across devices and Parents can follow along. A child never signs up: a **Parent** signs in with their own account, creates the **Player** profile and so gives consent for it, and the child switches into it on that device with a PIN. A child never brings in another family; **Parents** sign up for themselves (see [ADR 0010](./0010-parent-sign-up-is-open.md)).

We deliberately do not build anything social between **Players**: no friend lists, no leaderboards, no seeing another child's **Player Card** or progress, even when friends use the app. Only the **Player's** own **Parent** (and later, **Coaches** the **Parent** approves) can see a **Player's** progress. This keeps it a training app rather than a social app for children, and keeps the data-protection footprint small.

## Considered Options

- **Device-only storage, no sign-in**: simplest, but rejected because progress has to survive across devices and be visible to the **Parent**.
- **Child accounts with their own login**: rejected; an 8-year-old has no email, and parental consent is required for children under 13.
- **A shared friend group with a leaderboard**: proposed and rejected; motivating, but it turns the app social and is hard on the child who always comes last.
