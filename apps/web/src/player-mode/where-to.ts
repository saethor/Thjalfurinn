import type { OutboxRun } from '../session-run/outbox.ts';

// Where the route guards send a Device: pure decisions, so they're tested without a router. The
// guards only spare a screen that would be refused; the server is the check (ADR 0016).

/** What the Device knows of its mode: the server's answer, or the last one it kept. */
export type DeviceMode = { mode: 'parent' | 'player'; parentId: string };

/**
 * Where a screen for `audience` sends the Device instead, or null when it opens. With the mode
 * unknown (no wifi, nothing kept) it opens: it can't reach the server either.
 */
export function homeFor(audience: 'parent' | 'player', device: DeviceMode | null): '/' | '/player' | null {
  if (device === null || device.mode === audience) return null;
  return device.mode === 'player' ? '/player' : '/';
}

/**
 * Where a Device goes once nobody is signed in on it (signed out remotely, or the session expired).
 * One that was in Player Mode, with that Parent's runs waiting in the Outbox, stays on the Player
 * Mode home, which says a Parent needs to sign in (story 88); anything else goes to sign in.
 */
export function signedOutGoesTo(
  lastDevice: DeviceMode | null,
  outbox: readonly Pick<OutboxRun, 'parentId' | 'status'>[],
): '/player' | '/sign-in' {
  if (lastDevice?.mode !== 'player') return '/sign-in';
  const waiting = outbox.some((run) => run.parentId === lastDevice.parentId && run.status === 'waiting');
  return waiting ? '/player' : '/sign-in';
}
