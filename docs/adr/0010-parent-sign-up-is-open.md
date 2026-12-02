# Parent sign-up is open, for now

Anyone with an email can become a **Parent**: they enter their email, follow the magic link, and the account is created. Nothing is checked against a list. This replaces the line in ADR 0001 that families join only by one **Parent** inviting another. Invites come back with their own wayfinder map, as a way to share a **Player** between **Parents**. That map decides whether sign-up should close again; closing it is one Better Auth setting (`disableSignUp`).

Because nobody vouches that a new account belongs to a parent, consent moves to the moment a **Player** is created: the **Parent** confirms they are the child's parent or guardian. The sign-in screen links to a privacy notice. The magic-link endpoint is rate-limited per IP and per email, so the form can't be used to flood an inbox or burn the email quota.

The **Admin** is the account whose email matches the `ADMIN_EMAIL` setting. It gets the `admin` role when it is created.

## Considered Options

- **An allow-list of Parent emails in config**: cheap and closer to "a handful of invited families", but every new family would need a redeploy, and it would be thrown away once invites exist.
- **An allow-list table managed by the Admin**: needs the Admin page, which is a separate effort.
- **The Admin creates Parents by hand**: the same problem, and more work for the Admin.

## Consequences

- Strangers can create accounts and **Players**. The data-protection footprint is what keeps that acceptable: **Players** never see each other (ADR 0001), and a **Player** has no email or login.
- Until invites exist, a **Player** has exactly one **Parent**: the one who created them.
