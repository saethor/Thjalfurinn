/** A request that never reached Þjálfurinn (or the animations bucket): no wifi, or the server is down. */
export class CouldNotReach extends Error {
  constructor(cause: unknown) {
    super('The server could not be reached.', { cause });
    this.name = 'CouldNotReach';
  }
}

/**
 * `fetch`, with a request that never got an answer thrown as `CouldNotReach`. `fetch` rejects with
 * a TypeError only then; any other TypeError is a bug, and stays one. An abort stays an abort.
 */
export function reaching(fetchImpl: typeof fetch): typeof fetch {
  return async (input, init) => {
    try {
      return await fetchImpl(input, init);
    } catch (error) {
      if (error instanceof TypeError) throw new CouldNotReach(error);
      throw error;
    }
  };
}

/** `fetch` that throws `CouldNotReach` when nothing answers. Every request the app makes goes through it. */
export const fetchOrCouldNotReach: typeof fetch = reaching((input, init) => fetch(input, init));

/** Whether a request failed because Þjálfurinn couldn't be reached at all, as with no wifi. */
export function couldNotReach(error: unknown): boolean {
  return !navigator.onLine || error instanceof CouldNotReach;
}
