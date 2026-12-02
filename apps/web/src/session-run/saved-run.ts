import { queryOptions } from '@tanstack/react-query';
import { inTransaction, OUTBOX_STORE, RUN_STORE } from '../offline/device-database.ts';
import { keepInOutbox } from './outbox-store.ts';
import { runFacts, type SessionRun, stoppedOnLeaving } from './session-run.ts';

// The run on screen, saved in IndexedDB as it goes, so a tab that was closed, discarded or ran out
// of battery brings it back paused. Only one run exists at a time: it lives under one key. A
// finished run stays until the Player taps Done, so a reload keeps the scoring screen; its facts are
// in the outbox from the moment it finished.

const RUN_KEY = 'current';

function inRunStore<T>(mode: IDBTransactionMode, request: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return inTransaction([RUN_STORE], mode, (transaction) => {
    const asked = request(transaction.objectStore(RUN_STORE));
    return () => asked.result;
  });
}

/** The run saved on this device, finished or not, or null when there is none. */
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

/**
 * Saves a finished run and, in the same transaction, puts its facts in the outbox tagged with its
 * Parent: once this resolves, the run can't be lost (ADR 0012). Finishing it again changes nothing.
 */
export function saveFinishedRun(run: SessionRun): Promise<void> {
  return inOrder(() =>
    inTransaction([RUN_STORE, OUTBOX_STORE], 'readwrite', (transaction) => {
      transaction.objectStore(RUN_STORE).put(run, RUN_KEY);
      const facts = runFacts(run);
      if (facts !== null) keepInOutbox(transaction, facts, run.plan.parentId);
      return () => undefined;
    }),
  );
}

export function forgetSavedRun(): Promise<void> {
  return inOrder(() => inRunStore('readwrite', (store) => store.delete(RUN_KEY)));
}

/**
 * Leaving Player Mode: a saved run that hasn't finished is stopped where it was last seen and its
 * facts go to the outbox, like any stopped run; the saved run is then forgotten.
 */
export function stopSavedRun(at: number): Promise<void> {
  return inOrder(() =>
    inTransaction([RUN_STORE, OUTBOX_STORE], 'readwrite', (transaction) => {
      const store = transaction.objectStore(RUN_STORE);
      const saved = store.get(RUN_KEY);
      saved.onsuccess = () => {
        const run = saved.result as SessionRun | undefined;
        if (run === undefined) return;
        const facts = runFacts(stoppedOnLeaving(run, at));
        if (facts !== null) keepInOutbox(transaction, facts, run.plan.parentId);
        store.delete(RUN_KEY);
      };
      return () => undefined;
    }),
  );
}

/**
 * The run still going (paused or left behind), for the screens that block a second one: device
 * data, so it never waits for the network. A finished run doesn't count: it's only kept for its
 * scoring screen.
 */
export const savedRunQuery = queryOptions({
  queryKey: ['saved-run'],
  queryFn: async () => {
    const saved = await readSavedRun();
    return saved?.phase === 'finished' ? null : saved;
  },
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
