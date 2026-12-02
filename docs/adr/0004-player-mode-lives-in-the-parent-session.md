# Players are not auth accounts; Player Mode lives in the Parent's session

A **Player** has no Better Auth account, email or password. A **Parent** signs in with a magic link or a passkey. On that device, a **Player** enters **Player Mode** by picking their **Player Card** and typing a PIN. The server verifies the PIN and records the active **Player** on the **Parent's** session. Every request in **Player Mode** is authorised as that **Player**, and **Parent** screens are closed.

Leaving **Player Mode** needs the **Parent**, so a child can't simply tap out into the **Parent's** account. How the **Parent** confirms is in [ADR 0011](./0011-leaving-player-mode-prefers-a-passkey-and-never-traps.md).

The **Admin** is a role on a **Parent's** account, set with Better Auth's `admin` plugin.

## Considered Options

- **Child accounts**: rejected; see [ADR 0001](./0001-parent-owned-player-accounts.md).
- **No lock on leaving Player Mode**: rejected. A child could reach the **Parent's** screens, and the owner's account is also the **Admin**.
