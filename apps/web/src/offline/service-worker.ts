import { registerSW } from 'virtual:pwa-register';
import type { AnyRouter } from '@tanstack/react-router';

/**
 * Registers the service worker, which precaches the app on each deploy so it opens with no wifi.
 * A new version waits (`registerType: 'prompt'`) and takes over on the next navigation to a screen
 * that isn't the Session Run, so a page never reloads during a run.
 */
export function startServiceWorker(router: AnyRouter) {
  let applyUpdate: (() => Promise<void>) | null = null;
  const updateServiceWorker = registerSW({
    immediate: true,
    onNeedRefresh() {
      applyUpdate = () => updateServiceWorker(true);
    },
  });
  router.subscribe('onResolved', ({ toLocation }) => {
    if (applyUpdate !== null && toLocation.pathname !== '/run') void applyUpdate();
  });
}

/**
 * Asks the browser not to clear the device's storage under pressure: it holds runs in progress
 * and runs waiting to be sent. The browser may say no; nothing changes then.
 */
export function askToKeepStorage() {
  void navigator.storage?.persist?.();
}
