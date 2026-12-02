/** Whether a request failed because Þjálfurinn couldn't be reached at all, as with no wifi. */
export function couldNotReach(error: unknown): boolean {
  return !navigator.onLine || error instanceof TypeError;
}
