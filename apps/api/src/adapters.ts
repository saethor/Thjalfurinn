import type { FamilyAdapters } from '@thjalfurinn/family';
import type { LibraryAdapters } from '@thjalfurinn/library';
import type { ProgressAdapters } from '@thjalfurinn/progress';
import type { SharedAdapters } from '@thjalfurinn/shared';
import type { TrainingAdapters } from '@thjalfurinn/training';

/** A file of the built web app, ready to send. */
export type WebFile = { body: Uint8Array<ArrayBuffer>; contentType: string; cacheControl: string };

/** The built web app (apps/web's `dist`), which the API serves next to /rpc. */
export type WebApp = {
  /** The file at a URL path such as `/assets/index-1a2b.js`, or null when the build has none. */
  file(path: string): Promise<WebFile | null>;
};

/** Where an error nobody expected goes: Sentry in production, a list in tests. */
export type ErrorReports = {
  report(error: unknown): void;
};

// Everything the application needs from the outside world. One group per context, typed by that
// context's own ports, plus the cross-cutting adapters. The ports a context reads from another
// context are not here: createRouter fills them with the readers that context publishes.
// main.ts passes the real adapters, tests pass in-memory fakes.
export type AppAdapters = {
  shared: SharedAdapters;
  family: FamilyAdapters;
  library: LibraryAdapters;
  training: TrainingAdapters;
  progress: ProgressAdapters;
  webApp: WebApp;
  errorReports: ErrorReports;
};
