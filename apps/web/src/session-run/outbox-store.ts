import { queryOptions } from '@tanstack/react-query';
import { inTransaction, OUTBOX_STORE } from '../offline/device-database.ts';
import { type OutboxRun, waiting } from './outbox.ts';
import type { SessionRunFacts } from './session-run.ts';

// The outbox on the device: finished runs by run id, kept until the server has recorded them, through
// sign-out, Switch Player and leaving Player Mode (ADR 0012). Only this module and `saved-run.ts`
// (which writes a finished run here in the same transaction as the run itself) touch the store.

/**
 * Within a transaction over the outbox: keeps a finished run, unless it is kept already, so a run
 * finished again (the scoring screen reloaded) keeps its tries and any failure.
 */
export function keepInOutbox(transaction: IDBTransaction, facts: SessionRunFacts, parentId: string): void {
  const store = transaction.objectStore(OUTBOX_STORE);
  const kept = store.get(facts.id);
  kept.onsuccess = () => {
    if (kept.result === undefined) store.put(waiting(facts, parentId), facts.id);
  };
}

/** Every finished run on the device the server hasn't recorded, any Parent's. */
export function readOutbox(): Promise<OutboxRun[]> {
  return inTransaction([OUTBOX_STORE], 'readonly', (transaction) => {
    const all = transaction.objectStore(OUTBOX_STORE).getAll();
    // Only this module writes the store, so whatever is there is a OutboxRun.
    return () => all.result as OutboxRun[];
  });
}

/** Writes the run as it is after a try to send it: null once the server has it. */
export function updateOutboxRun(id: string, run: OutboxRun | null): Promise<void> {
  return inTransaction([OUTBOX_STORE], 'readwrite', (transaction) => {
    const store = transaction.objectStore(OUTBOX_STORE);
    // Only a run still kept is updated: one forgotten meanwhile (sent by another tab) stays gone.
    const kept = store.get(id);
    kept.onsuccess = () => {
      if (kept.result === undefined) return;
      if (run === null) store.delete(id);
      else store.put(run, id);
    };
    return () => undefined;
  });
}

/** The outbox, for the screens that show what is waiting: device data, so it never waits for the network. */
export const outboxQuery = queryOptions({
  queryKey: ['outbox'],
  queryFn: readOutbox,
  staleTime: 0,
  networkMode: 'always',
});
