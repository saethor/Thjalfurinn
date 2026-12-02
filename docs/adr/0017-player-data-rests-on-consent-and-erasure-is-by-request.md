# Player data rests on the Parent's Consent, and erasure is by request

Sign-up is open (ADR 0010), so the app is outside GDPR's household exemption even though one private person runs it. That person is the controller, named in the privacy notice and reached at a dedicated address on the app's domain that Cloudflare Email Routing forwards to them.

A **Parent's** own account data (email, passkeys, sign-in sessions) is kept to provide the service they signed up for (Art. 6(1)(b)). A **Player's** data rests on **Consent**: the tick box when a **Parent** creates a **Player** (Art. 6(1)(a) with Art. 8), stored as a timestamp with the **Player**. The **Parent** gives it whatever the child's age, so the app collects no age, and a change in Iceland's age of digital consent (13 under Act 90/2018) doesn't touch it.

Withdrawing **Consent**, or any request for access or erasure, goes by email to that address. The owner checks it comes from the **Parent's** account email and acts by hand within one month (Art. 12(3)). Erased data stays in the encrypted backups until they roll off, at most 8 weeks (ADR 0014). There's no automatic purge of inactive accounts: data is kept until the **Parent** asks.

Sign-in sessions keep the IP address and browser, because the magic-link rate limit (ADR 0010) needs the IP. Magic-link tokens are stored hashed, and expired sessions and tokens are deleted within a day.

The privacy notice is a public route in the web app (`/personuvernd`, with `/privacy` redirecting) whose text is one Markdown file per locale in the repo, in Icelandic and English, with Icelandic authoritative. It is written for **Parents**. It states every processor, where it stores data and for how long, so changing a provider or a plan that changes a retention period changes the notice in the same PR. The sign-in screen and the **Consent** tick box both link to it. Cookies and on-device storage are strictly necessary, so there's no banner, only a section in the notice (Act 70/2022, Art. 88(2)).

## Considered Options

- **Contract with the Parent for Player data too**, with the tick box as a bare statement of parenthood: simpler, since nothing can be withdrawn. Rejected, because a child's data kept on a stranger's say-so is better grounded in an explicit, recorded **Consent**.
- **A delete button for Players and Parents in the skeleton**: rejected for now. Deleting a **Player** is out of scope (it brings retention questions about runs and awards), and at this size a request by email answered by hand meets the one-month deadline.
- **Deleting inactive accounts automatically**: deferred. It needs a job and a warning email, and the notice can promise it later.
- **Turning off IP tracking in Better Auth**: rejected, because it also turns off the rate limiter.

## Consequences

- The owner has to answer requests by hand, and the notice's numbers have to follow the providers' plans.
- Each provider's data processing agreement is accepted or signed when the account is set up.
