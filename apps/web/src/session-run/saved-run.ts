import { queryOptions } from '@tanstack/react-query';
import type { SessionRun } from './session-run.ts';

// The run in progress, saved in IndexedDB as it goes, so a tab that was closed, discarded or ran
// out of battery brings it back paused. Only one run exists at a time: it lives under one key.

const DATABASE = 'thjalfurinn';
/** Bump it, and add the new store in `upgradeneeded`, when another store is needed (the outbox). */
const VERSION = 1;
const RUN_STORE = 'session-run';
const RUN_KEY = 'current';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open(DATABASE, VERSION);
    opening.onupgradeneeded = () => {
      if (!opening.result.objectStoreNames.contains(RUN_STORE)) opening.result.createObjectStore(RUN_STORE);
    };
    opening.onsuccess = () => resolve(opening.result);
    opening.onerror = () => reject(opening.error);
  });
}

async function inRunStore<T>(mode: IDBTransactionMode, request: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(RUN_STORE, mode);
      const asked = request(transaction.objectStore(RUN_STORE));
      transaction.oncomplete = () => resolve(asked.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

/** The run saved on this device, or null when there is none. */
export async function readSavedRun(): Promise<SessionRun | null> {
  const saved: unknown = await inRunStore('readonly', (store) => store.get(RUN_KEY));
  // Only this module writes the store, so whatever is there is a SessionRun.
  return (saved as SessionRun | undefined) ?? null;
}

// Writes go one after another, in the order they were asked for, so a save can never land after
// the run was forgotten.
let lastWrite: Promise<unknown> = Promise.resolve();

function inOrder(write: () => Promise<unknown>): Promise<void> {
  const next = lastWrite.then(write, write);
  lastWrite = next.catch(() => undefined);
  return next.then(() => undefined);
}

export function saveRun(run: SessionRun): Promise<void> {
  return inOrder(() => inRunStore('readwrite', (store) => store.put(run, RUN_KEY)));
}

export function forgetSavedRun(): Promise<void> {
  return inOrder(() => inRunStore('readwrite', (store) => store.delete(RUN_KEY)));
}

/** The saved run, for the screens that block a second one: device data, so it never waits for the network. */
export const savedRunQuery = queryOptions({
  queryKey: ['saved-run'],
  queryFn: readSavedRun,
  staleTime: 0,
  networkMode: 'always',
});

const runsOnScreenInThisPage = new Set<string>();

/**
 * Whether the run has been on screen since this page loaded. One that hasn't was left behind by a
 * closed tab, so it comes back paused.
 */
export function hasBeenOnScreen(run: SessionRun): boolean {
  return runsOnScreenInThisPage.has(run.plan.id);
}

export function putOnScreen(run: SessionRun) {
  runsOnScreenInThisPage.add(run.plan.id);
}
