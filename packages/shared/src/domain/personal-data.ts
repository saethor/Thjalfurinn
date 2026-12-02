// Error reports carry internal IDs only (CODING_STANDARDS.md, "No personal data in logs or error
// reports"). Sentry's own scrubbers do the same on its side; this is the backstop in the app.

const personalKeys = new Set(['name', 'pin', 'email', 'photo', 'ip_address', 'remote_addr']);
const emailAddress = /[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+/g;

/**
 * A copy of `value` with every name, PIN, email, photo and IP address field removed (by key, at
 * any depth, in any letter case) and every email address in a string replaced.
 */
export function scrubPersonalData<T>(value: T): T {
  return scrub(value) as T;
}

/** Sentry's own description of the SDK and the device, which names no person. */
const sentrysOwnParts = new Set(['sdk', 'contexts']);

/**
 * Sentry's `beforeSend` backstop, for the API and the web app: everything the app, the request
 * and the person it happened to attach is scrubbed with `scrubPersonalData`, so only internal IDs
 * are left.
 */
export function scrubErrorReport<E extends object>(event: E): E {
  return Object.fromEntries(
    Object.entries(event).map(([part, value]) => [part, sentrysOwnParts.has(part) ? value : scrub(value)]),
  ) as E;
}

function scrub(value: unknown): unknown {
  if (typeof value === 'string') return value.replace(emailAddress, '[email]');
  if (Array.isArray(value)) return value.map(scrub);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, field]) => [
      key,
      personalKeys.has(key.toLowerCase()) ? '[removed]' : scrub(field),
    ]),
  );
}
