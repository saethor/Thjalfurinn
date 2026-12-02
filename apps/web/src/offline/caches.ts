// The service worker's runtime caches (vite.config.ts), named once for the worker and the app.

/** The Sessions and their Exercises the device has opened, stale-while-revalidate. */
export const LIBRARY_CACHE = 'library';

/** The last answer to `family.device`, network-first, so Player Mode opens with no wifi. */
export const DEVICE_CACHE = 'device';

/** Exercise animations (`.riv`): versioned by name, so cache-first. */
export const ANIMATIONS_CACHE = 'animations';
