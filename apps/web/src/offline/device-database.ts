// The app's IndexedDB database: what is kept on the device beyond the service worker's caches.
// `session-run` holds the run in progress (one, under one key); `outbox` holds finished runs the
// server hasn't recorded, by run id (ADR 0012).

const DATABASE = 'thjalfurinn';
/** Bump it, and create the new store in `upgradeneeded`, when another store is needed. */
const VERSION = 2;

export const RUN_STORE = 'session-run';
export const OUTBOX_STORE = 'outbox';
type Store = typeof RUN_STORE | typeof OUTBOX_STORE;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open(DATABASE, VERSION);
    opening.onupgradeneeded = () => {
      const database = opening.result;
      if (!database.objectStoreNames.contains(RUN_STORE)) database.createObjectStore(RUN_STORE);
      if (!database.objectStoreNames.contains(OUTBOX_STORE)) database.createObjectStore(OUTBOX_STORE);
    };
    opening.onsuccess = () => resolve(opening.result);
    opening.onerror = () => reject(opening.error);
  });
}

/**
 * Runs `work` in one transaction over `stores`: every request it makes lands, or none does. The
 * promise holds what `work` returned once the transaction has committed.
 */
export async function inTransaction<T>(
  stores: readonly Store[],
  mode: IDBTransactionMode,
  work: (transaction: IDBTransaction) => () => T,
): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(stores, mode);
      const result = work(transaction);
      transaction.oncomplete = () => resolve(result());
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}
