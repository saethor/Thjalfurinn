# Leaving Player Mode prefers a passkey, but never traps a Parent without one

Leaving **Player Mode** is a passkey sign-in by the same **Parent**, with user verification required. The server checks that the passkey belongs to the **Parent** whose session holds the active **Player**, deletes that session, and issues a fresh **Parent** session with no active **Player**. "Send me a link" is always offered beside the passkey: it emails the **Parent** a magic link, and opening it on the device ends **Player Mode** there. A passkey is encouraged (offered once after the first sign-in, then a quiet reminder on **Parent** screens) but never required to enter **Player Mode**. Nothing very secret sits behind **Player Mode**, so a **Parent** who can't get out is a worse failure than a child who gets out.

Accepted weak spots:

- The device lock accepts the device passcode or screen lock, not only Face ID or a fingerprint. A child who knows it can leave **Player Mode**.
- A child who can open the **Parent's** email on the device can leave **Player Mode** with the link.

Other rules that follow:

- **Switch Player** goes from the **Player Mode** home straight to the **Player Card** picker for the same **Parent's** **Players**. The chosen **Player** types their PIN, and the **Parent** isn't asked. It isn't offered during a **Session Run**: the **Player** stops the run first.
- While a session has an active **Player**, Better Auth's own endpoints are on an allow-list: only reading the session and passkey or magic-link sign-in (the exits). Everything else, including `/admin/*`, user updates, passkey management, session listing and revocation, and sign-out, is refused. New plugin endpoints are closed by default.
- Recovery when no exit works: the **Parent** signs in on another device and signs the stuck device out from their list of signed-in devices. That device goes to the signed-out screen, not to **Parent** screens.

## Considered Options

- **A required device lock with no other way out** (the first version of ADR 0004): dropped. A **Parent** without a passkey, or away from the device that holds it, would be stuck.
- **Our own WebAuthn check that keeps the session** (about 60 lines on `@simplewebauthn/server`): rejected. Better Auth has no step-up yet, and a fresh session with no active **Player** is what leaving should produce anyway. If upstream adds an assertion-only endpoint, it can replace the sign-in.
- **A Parent PIN to leave Player Mode**: rejected. It's one more secret to remember, and a child can learn a PIN as easily as a passcode.
- **Switch Player only through the Parent**: rejected as too much friction for siblings sharing a tablet. The other **Player's** PIN still guards each **Player Card**.

## Consequences

- The **Admin** is a **Parent**, so a child who gets out of **Player Mode** on the owner's device reaches the **Admin** page. Any extra check there is the **Admin** page's own decision.
