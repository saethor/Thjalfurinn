import { useEffect, useState } from 'react';

/**
 * Keeps the screen awake while mounted: asked for on Start and again every time the page comes back
 * into view (the browser lets go of it whenever the page is hidden). Returns whether a lock is held,
 * so the run can say when the tablet may sleep.
 */
export function useWakeLock(): boolean {
  const [held, setHeld] = useState(false);

  useEffect(() => {
    let sentinel: WakeLockSentinel | null = null;
    let gone = false;

    async function request() {
      if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (gone) {
          await lock.release();
          return;
        }
        sentinel = lock;
        setHeld(true);
        lock.addEventListener('release', () => setHeld(false));
      } catch {
        // Refused (battery saver, no permission): the indicator says the screen may sleep.
        setHeld(false);
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'visible') void request();
    }

    void request();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      // Nothing waits on letting go: the run screen is leaving.
      void sentinel?.release();
    };
  }, []);

  return held;
}
