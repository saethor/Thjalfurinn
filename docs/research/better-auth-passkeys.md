# Better Auth: magic links, passkeys and a step-up confirmation

Research for [issue #4](https://github.com/saethor/Thjalfurinn/issues/4), feeding [ADR 0004](../adr/0004-player-mode-lives-in-the-parent-session.md).
Read on 2026-12-02 against `better-auth/better-auth` at commit
[`b7cae67`](https://github.com/better-auth/better-auth/tree/b7cae67d4eb8bf667e540e3ed0dddbc269db277d)
(`better-auth` and `@better-auth/passkey` 1.7.29). Source links below are pinned to that commit; line numbers refer to it.

## Short answer

- **Magic link and passkey work side by side.** Both are sign-in methods that end in an ordinary Better Auth session for the same user row. A magic-link sign-in creates a brand-new (so "fresh") session, which is exactly what passkey enrolment requires.
- **Player Mode state on the session: yes.** Add a `session.additionalFields.activePlayerId` with `input: false`. The client cannot set or clear it through `/update-session`; only our server code can write it.
- **Step-up re-auth: not native.** Better Auth has no "verify a passkey without signing in" endpoint. `/passkey/verify-authentication` always creates a *new* session and does not check that the passkey belongs to the current user. It can still be bent to fit ADR 0004 (see [Step-up](#step-up-confirming-with-a-passkey-before-leaving-player-mode)), or we write one small endpoint on `@simplewebauthn/server`. An upstream PR adding `verify-assertion` is open but not merged.
- **Passkey enrolment after magic link** is app UI: after sign-in, if `listUserPasskeys` is empty, offer a button that calls `authClient.passkey.addPasskey()`. There is no built-in prompt.
- **`admin` plugin role** is a `user.role` string column (`input: false`), with `adminRoles` / `adminUserIds` options. Its `/admin/*` endpoints know nothing about Player Mode, so we must guard them.
- **Restricting sign-up:** `magicLink({ disableSignUp: true })` plus creating Parents ourselves on invite, or a `databaseHooks.user.create.before` allow-list. The magic-link email is still sent to unknown addresses unless `sendMagicLink` checks first.
- **Platforms:** passkeys work on iPadOS 16+ Safari and Android 9+ Chrome. Both sync passkeys (iCloud Keychain, Google Password Manager) and support cross-device sign-in with a QR code. "Device lock" means the device's biometrics **or its passcode / screen lock**, so a child who knows the iPad passcode can pass the check.

## 1. How the magic-link and passkey plugins fit together

**Magic link.** `POST /sign-in/magic-link` stores a single-use token in the `verification` table and calls our `sendMagicLink({ email, url, token, metadata }, ctx)`. Default expiry is 300 s and default rate limit is 5 per 60 s on both endpoints ([docs](https://better-auth.com/docs/plugins/magic-link), [`packages/better-auth/src/plugins/magic-link/index.ts#L259-L310`](https://github.com/better-auth/better-auth/blob/b7cae67d4eb8bf667e540e3ed0dddbc269db277d/packages/better-auth/src/plugins/magic-link/index.ts#L259-L310)). `GET /magic-link/verify` consumes the token atomically, finds or creates the user (`emailVerified: true`), **creates a new session** and sets the session cookie, then redirects to `callbackURL`, or to `newUserCallbackURL` when the user was just created (same file, L398-L493).

**Passkey.** `@better-auth/passkey` is a separate package built on SimpleWebAuthn (`@simplewebauthn/server` ^13.3.2) ([docs](https://better-auth.com/docs/plugins/passkey), `packages/passkey/package.json`). It adds a `passkey` table (`credentialID`, `publicKey`, `counter`, `userId`, `transports`, `aaguid`, ...) and these endpoints ([`packages/passkey/src/index.ts`](https://github.com/better-auth/better-auth/blob/b7cae67d4eb8bf667e540e3ed0dddbc269db277d/packages/passkey/src/index.ts)):

| Endpoint | Session needed | Notes |
|---|---|---|
| `GET /passkey/generate-register-options` | yes, **fresh** (by default) | `sensitiveSessionMiddleware` + `freshSessionMiddleware` (`packages/passkey/src/routes.ts` L217-L223) |
| `POST /passkey/verify-registration` | yes, fresh | same middleware (L637-L644) |
| `GET /passkey/generate-authenticate-options` | optional | if a session exists, `allowCredentials` is narrowed to *that user's* passkeys (L528-L565) |
| `POST /passkey/verify-authentication` | no | verifies the assertion, then **always creates a new session** and sets the cookie (L897-L1090) |
| `list-user-passkeys`, `delete-passkey`, `update-passkey` | yes | not fresh-gated |

Line numbers in this section refer to [`packages/passkey/src/routes.ts`](https://github.com/better-auth/better-auth/blob/b7cae67d4eb8bf667e540e3ed0dddbc269db277d/packages/passkey/src/routes.ts).

The challenge lives in the `verification` table, keyed by a signed `better-auth-passkey` cookie, for 5 minutes (`index.ts` `MAX_AGE_IN_SECONDS`).

`userVerification` defaults to `"preferred"`. The server only *enforces* user verification when `authenticatorSelection.userVerification === "required"` (`requireUserVerification`, `routes.ts` L1017-L1018 and L754-L755). **For ADR 0004 we must set `userVerification: "required"`.** Otherwise an assertion without a Face ID / passcode check would also pass.

Both plugins write to the same `user` and `session` tables, so a Parent can use either one. The client `signIn.passkey({ autoFill: true })` supports conditional UI (passkey autofill on the email field, with `autocomplete="email webauthn"`).

## 2. Extra state on the session: the active Player

Better Auth supports custom session columns through `session.additionalFields` ([database docs, "Extending core schema"](https://better-auth.com/docs/concepts/database#extending-core-schema)). Each field has `input` (default `true`) and `returned` (default `true`).

**This matters for us:** Better Auth exposes `POST /update-session` to any signed-in client, and it writes any additional session field that allows input ([`packages/better-auth/src/api/routes/update-session.ts`](https://github.com/better-auth/better-auth/blob/b7cae67d4eb8bf667e540e3ed0dddbc269db277d/packages/better-auth/src/api/routes/update-session.ts); [session docs, "Update Session"](https://better-auth.com/docs/concepts/session-management)). With the default `input: true`, a child could call `authClient.updateSession({ activePlayerId: null })` and leave Player Mode. With `input: false`, `parseInputData` throws `FIELD_NOT_ALLOWED` for a truthy value and silently skips a falsy one, so the client can neither set nor clear it ([`packages/better-auth/src/db/schema.ts#L146-L176`](https://github.com/better-auth/better-auth/blob/b7cae67d4eb8bf667e540e3ed0dddbc269db277d/packages/better-auth/src/db/schema.ts#L146-L176)).

```ts
session: {
  additionalFields: {
    activePlayerId: { type: "string", required: false, input: false },
  },
},
```

`input: false` also blocks `auth.api.updateSession` on the server, because it runs the same parser. Our server writes the field itself: through Drizzle on the `session` row, or `(await auth.$context).internalAdapter.updateSession(token, { activePlayerId })`. The docs' table says the same: for `input: false`, "use an application-owned database write" (database docs, L684-L685).

An alternative that fits the four-context layout better is a `family.player_mode` table keyed by session id. Better Auth never sees it, and a session's deletion cascades it away. Either works. The session column is simpler and comes back in `getSession` for free.

**Cookie cache caveat.** `session.cookieCache` is **off by default**. If we turn it on, session fields are served from a signed cookie for up to `maxAge` (5 min default), so a server-side change to `activePlayerId` may be read stale ([session docs, "Cookie Cache"](https://better-auth.com/docs/concepts/session-management)). Leave it off, or read Player Mode from the database on every authorisation check.

## 3. Step-up: confirming with a passkey before leaving Player Mode

**Better Auth has no native step-up re-auth.**

- `freshAge` / `freshSessionMiddleware` only check `session.createdAt` against a time window (default 1 day). They never ask the user to authenticate again ([`packages/better-auth/src/api/routes/session.ts#L597-L622`](https://github.com/better-auth/better-auth/blob/b7cae67d4eb8bf667e540e3ed0dddbc269db277d/packages/better-auth/src/api/routes/session.ts#L597-L622); [session docs, "Session Freshness"](https://better-auth.com/docs/concepts/session-management)).
- `/passkey/verify-authentication` is a **login**: it always calls `internalAdapter.createSession(passkey.userId)` and replaces the cookie (`routes.ts` L1047-L1066). It looks the passkey up by `credentialID` alone and **never compares `passkey.userId` with the current session's user**.
- This is known upstream: issue [#8071 "Passkey re-authentication without session creation (step-up auth)"](https://github.com/better-auth/better-auth/issues/8071) (open), [#12184](https://github.com/better-auth/better-auth/issues/12184) (same for magic link, open) and [#10494 "sudo mode"](https://github.com/better-auth/better-auth/issues/10494) (open). [#5099](https://github.com/better-auth/better-auth/issues/5099) was closed with "build it yourself". PR [#9620 "feat(passkey): add `verifyPasskey` for step-up auth"](https://github.com/better-auth/better-auth/pull/9620) adds `POST /passkey/verify-assertion` (no new session, checks that the passkey belongs to the current user). It has been **open and unmerged since May 2026**.

Two workable designs for ADR 0004:

### Option A: use the plugin's own sign-in as the confirmation (no new auth code)

Leaving Player Mode = signing in again with a passkey. The new session has no `activePlayerId`, so the device is back in Parent mode.

1. The client calls `authClient.signIn.passkey()` from a tap on "Hætta í leikmannaham". Options come from `generate-authenticate-options`. Since a (Player Mode) session exists, `allowCredentials` lists only that Parent's passkeys.
2. In `passkey({ authentication: { afterVerification } })` (it runs *before* the session is created and can throw, `routes.ts` L1027-L1032, `types.ts`), load the current session with `getSessionFromCtx(ctx)`. Load the passkey by `clientData.id` and **throw unless `passkey.userId === session.user.id`**. Then delete the old session row, so the Player Mode session can't be replayed.
3. Set `authenticatorSelection.userVerification: "required"`.

Cost: a session row is replaced on every exit (harmless at our scale). A Player Mode guard (section 5) must allow these two endpoints.

### Option B: our own `leavePlayerMode` endpoint on `@simplewebauthn/server`

This is what the #5099 / #8071 reporters did, and what PR #9620 would give us later. About 60 lines:

1. Generate options with `allowCredentials` = this Parent's rows from the `passkey` table and `userVerification: "required"`. Store the challenge server-side, bound to the session.
2. Verify with `verifyAuthenticationResponse` (`requireUserVerification: true`) against the stored `publicKey` and `counter`, check `passkey.userId === session.userId`, update the counter, then clear `activePlayerId` on the *same* session.

This keeps one session and states the intent explicitly ("confirm", not "sign in"). The cost is owning WebAuthn code that duplicates the plugin. If #9620 lands, swap to it.

**Recommendation:** A is enough for the MVP and needs no WebAuthn code of our own. B is cleaner if session churn or the "sign in again" semantics bother us. Either way, a **Parent without a passkey cannot leave Player Mode on that device**. The fallback is a magic link to their email, which also creates a fresh session without `activePlayerId`, so we should offer it.

## 4. Offering passkey enrolment after a magic-link sign-in

No built-in prompt. The pattern:

- Pass `newUserCallbackURL` (first sign-in) and `callbackURL` to `signIn.magicLink`. On landing, call `authClient.passkey.listUserPasskeys()`. If it is empty, show "Bæta við lykli (Face ID)", which calls `authClient.passkey.addPasskey({ name })`.
- Registration requires a **fresh** session (`requireSession` defaults to `true`, gated by `freshSessionMiddleware`; `freshAge` defaults to 1 day). The session a magic link creates is brand new, so enrolment right after sign-in always works. A Parent who comes back days later gets `SESSION_NOT_FRESH` and has to sign in again first. Tune `session.freshAge` if that is too strict.
- Call `addPasskey` from a user tap. Historically WebKit refused `navigator.credentials.create/get` without a user gesture ([WebKit bug 213595](https://bugs.webkit.org/show_bug.cgi?id=213595)). It reportedly relaxed this later, but we did not confirm when from a primary source, so tie the call to a tap anyway.
- `addPasskey({ useAutoRegister: true })` (conditional create) is only for upgrading a just-autofilled *password*, so it doesn't apply to magic link (`packages/passkey/src/client.ts` L165-L170).
- Because ADR 0004 depends on a passkey, the Parent onboarding flow should strongly push enrolment *before* the first Player Mode, and on each new device.

## 5. The `admin` plugin role

- Adds `user.role` (string), `user.banned`, `banReason`, `banExpires` and `session.impersonatedBy`, all `input: false` ([`packages/better-auth/src/plugins/admin/schema.ts`](https://github.com/better-auth/better-auth/blob/b7cae67d4eb8bf667e540e3ed0dddbc269db277d/packages/better-auth/src/plugins/admin/schema.ts)).
- "An admin is any user assigned the `admin` role or any user whose ID is included in the `adminUserIds` option." `defaultRole` (default `"user"`) and `adminRoles` (default `["admin"]`) are configurable, and custom access control is possible via `ac` / `roles` ([admin docs](https://better-auth.com/docs/plugins/admin)). Server-side checks use `auth.api.userHasPermission`.
- Endpoints under `/admin/*` include create user, set role, ban, **impersonate**, set password, delete. `role` is on the user, so it rides along in every session of the owner, including one in Player Mode.

**Implication for ADR 0004:** Better Auth's own endpoints don't know about Player Mode. While `activePlayerId` is set, the owner's session could still call `/admin/*`, `/update-user`, `/passkey/delete-passkey`, `/list-sessions`, `/revoke-*` and so on directly. Add a global `hooks.before` ([hooks docs](https://better-auth.com/docs/concepts/hooks)) that loads the session and, when `activePlayerId` is set, rejects every Better Auth path except an allow-list: `/get-session`, `/sign-out`, `/passkey/generate-authenticate-options`, `/passkey/verify-authentication`, plus the magic-link endpoints for the fallback. Our own oRPC middleware does the same for Parent and Admin procedures. Sign-out is safe to allow: getting back in needs a passkey or the inbox.

## 6. Restricting sign-up (allow-list, invites)

- `magicLink({ disableSignUp: true })`: verifying a link for an unknown email redirects with `new_user_signup_disabled` and creates nothing (`magic-link/index.ts` L431-L461). **The link is still generated and `sendMagicLink` is still called for unknown emails.** The `/sign-in/magic-link` handler doesn't look the user up (L259-L310), so `sendMagicLink` should check whether the user exists, quietly skip unknown ones, and return the same response either way to avoid user enumeration.
- Then create Parents ourselves: the first one by seed or admin `createUser`, the rest when a Parent-to-Parent invite is accepted (server-side create, then send the magic link).
- Or keep sign-up on and gate it: `databaseHooks.user.create.before` can `return false` or `throw new APIError(...)` ([database docs, "Database Hooks"](https://better-auth.com/docs/concepts/database#database-hooks)). Magic-link verify forwards a thrown `APIError` code to the error callback URL (L446-L452). Check the email against a pending-invite table or an env allow-list there. This covers every sign-up path at once.
- Passkeys cannot create users unless we set `registration.requireSession: false` with `resolveUser`. We won't, so they add no sign-up path.

## 7. iPadOS Safari and Android Chrome

| | iPadOS (Safari) | Android (Chrome) |
|---|---|---|
| Minimum | iPadOS 16 ([passkeys.dev device support](https://passkeys.dev/device-support/)) | Android 9 ([Google: supported environments](https://developers.google.com/identity/passkeys/supported-environments)) |
| Synced store | iCloud Keychain. Passkeys "sync across a user's devices using iCloud Keychain" ([Apple: About the security of passkeys](https://support.apple.com/en-us/102195)) | Google Password Manager by default; other providers on Android 14+ (Google, same page) |
| Unlock | Face ID / Touch ID ([Apple iPad guide](https://support.apple.com/guide/ipad/sign-in-with-passkeys-in-safari-ipad75b601cd/ipados)), or the device passcode | Device screen lock or GPM PIN (Google, same page) |
| Autofill (conditional UI) | iOS/iPadOS 16.1+ (passkeys.dev) | Chrome 108+ (passkeys.dev) |
| Cross-device (QR / hybrid) | yes, 16+ | yes, Chrome on all platforms (Google) |

Limits that matter to us:

- **The device lock is the device's lock, passcode included.** WebAuthn user verification is a local check that the platform performs, by biometrics *or* PIN/passcode ([W3C WebAuthn Level 3, "User Verification"](https://www.w3.org/TR/webauthn-3/#user-verification)). On a family iPad whose passcode the child knows, or where the child's face is enrolled, the child can pass the "Parent confirms" step. ADR 0004 should say so. The Parent's mitigation is device settings, not our code.
- **The passkey has to be reachable from the device.** Child's or shared iPad signed into the Parent's Apple ID: the passkey syncs there. Signed into a different Apple ID (for example the child's own): the Parent's passkey isn't there, and they confirm with the QR code from their own phone (hybrid). That works but is slower. Enrolling a passkey *on* the shared tablet only works if that tablet's credential store belongs to the Parent.
- **RP ID** must be `thjalfurinn.saethor.is` (or `saethor.is`), served over HTTPS, and the same in the installed PWA and in the browser. Set `rpID`, `rpName` and `origin` explicitly in production; the plugin's default `rpID` is `"localhost"` (`types.ts`).
- Call `get()` / `create()` directly from a tap handler (see the WebKit gesture note in section 4).

## Open questions

- Option A or B for step-up (section 3). Revisit if PR #9620 merges.
- Store `activePlayerId` on the Better Auth `session` row or in a `family` table keyed by session id?
- Should ADR 0004 mention the passcode caveat and the magic-link fallback for leaving Player Mode?
