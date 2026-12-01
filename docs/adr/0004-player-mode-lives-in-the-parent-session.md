# Players are not auth accounts; Player Mode lives in the Parent's session

A **Player** has no Better Auth account, email or password. A **Parent** signs in with a magic link or a passkey. On that device, a **Player** enters **Player Mode** by picking their **Player Card** and typing a PIN. The server verifies the PIN and records the active **Player** on the **Parent's** session. Every request in **Player Mode** is authorised as that **Player**, and **Parent** screens are closed.

Leaving **Player Mode** requires the **Parent** to confirm with the device lock (a passkey prompt such as Face ID). Without that, a child could tap out into the **Parent's** account. Because the owner is also the **Admin**, that would include the **Admin** page.

The **Admin** is a role on a **Parent's** account, set with Better Auth's `admin` plugin.

## Considered Options

- **Child accounts**: rejected; see [ADR 0001](./0001-parent-owned-player-accounts.md).
- **A Parent PIN to leave Player Mode**: rejected; it is one more secret to remember when the device lock already does the job.
- **No lock on leaving Player Mode**: rejected, because of the **Admin** exposure described above.
