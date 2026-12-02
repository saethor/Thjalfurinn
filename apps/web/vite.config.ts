import { lingui } from '@lingui/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { ANIMATIONS_CACHE, DEVICE_CACHE, LIBRARY_CACHE } from './src/offline/caches.ts';

// Where the API runs. The end-to-end suite starts its own on another port.
const api = process.env.THJALFURINN_API_URL ?? 'http://127.0.0.1:4000';

// The dev server and `vite preview` both pass the API's paths through, so the web app calls one
// origin and Better Auth's session cookie is same-site, with no CORS. In production the API serves
// the built app itself, on the same origin.
const proxy = { '/rpc': api, '/api': api };

export default defineConfig({
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    // Compiles the .po catalogs on import and transforms Lingui's macros, without Babel.
    lingui({ macroTransform: true, failOnMissing: true }),
    react(),
    tailwindcss(),
    // The service worker: the app opens and runs with no wifi (spec #35, "Offline and syncing").
    VitePWA({
      // Working offline in the browser is the bar; installing the app isn't (no manifest).
      manifest: false,
      // A new version waits instead of reloading the page, which could be mid-run
      // (`offline/service-worker.ts` applies it between screens).
      registerType: 'prompt',
      injectRegister: false,
      workbox: {
        // The app shell, every route's chunk (the privacy notice included), fonts and WASM.
        globPatterns: ['**/*.{js,css,html,svg,png,woff,woff2,wasm}'],
        navigateFallback: '/index.html',
        // The API's own pages (a magic link's /api/auth/...) and /health always go to the network.
        navigateFallbackDenylist: [/^\/api\//, /^\/rpc\//, /^\/health$/],
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.pathname === '/rpc/library/sessions' || url.pathname === '/rpc/library/session',
            method: 'GET',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: LIBRARY_CACHE },
          },
          {
            urlPattern: ({ url }) => url.pathname === '/rpc/family/device',
            method: 'GET',
            handler: 'NetworkFirst',
            options: { cacheName: DEVICE_CACHE },
          },
          {
            urlPattern: ({ url }) => url.pathname.endsWith('.riv'),
            method: 'GET',
            handler: 'CacheFirst',
            options: { cacheName: ANIMATIONS_CACHE, cacheableResponse: { statuses: [200] } },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
    proxy,
  },
  preview: {
    proxy,
  },
});
