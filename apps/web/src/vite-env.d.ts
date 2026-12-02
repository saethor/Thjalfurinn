/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  /** The web app's Sentry DSN, read at build time. Left out in development: nothing is reported. */
  readonly VITE_SENTRY_DSN?: string;
}
