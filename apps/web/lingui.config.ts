import { defineConfig } from '@lingui/conf';

// English is the source, keyed by its text; Icelandic is the default the app opens in
// (CODING_STANDARDS.md). `lingui compile --strict` fails when a translation is missing, so neither
// language ever falls back to the other.
export default defineConfig({
  sourceLocale: 'en',
  locales: ['en', 'is'],
  fallbackLocales: false,
  catalogs: [{ path: '<rootDir>/src/locales/{locale}', include: ['src'] }],
});
