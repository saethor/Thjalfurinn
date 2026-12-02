import { useSyncExternalStore } from 'react';

// Whether the last try to send the Outbox found the Parent's session ended (signed out remotely, or
// expired) while runs wait: someone has to sign in for them to be sent (ADR 0012). Device state,
// not server data, so it lives here and not in the query cache.

let mustSignIn = false;
const listeners = new Set<() => void>();

export function setParentMustSignIn(value: boolean): void {
  if (value === mustSignIn) return;
  mustSignIn = value;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Whether a Parent has to sign in before the Outbox can be sent. */
export function useParentMustSignIn(): boolean {
  return useSyncExternalStore(subscribe, () => mustSignIn);
}
