import type { Devices, FamilyAdapters } from '@thjalfurinn/family';
import type { LibraryAdapters } from '@thjalfurinn/library';
import type { OwnProgressAdapters } from '@thjalfurinn/progress';
import type { SharedAdapters, SignedIn } from '@thjalfurinn/shared';
import type { OwnTrainingAdapters } from '@thjalfurinn/training';

/** A file of the built web app, ready to send. */
export type WebFile = { body: Uint8Array<ArrayBuffer>; contentType: string; cacheControl: string };

/** The built web app (apps/web's `dist`), which the API serves next to /rpc. */
export type WebApp = {
  /** The file at a URL path such as `/assets/index-1a2b.js`, or null when the build has none. */
  file(path: string): Promise<WebFile | null>;
};

/** Signing in: who is behind a request, and the HTTP endpoints for signing in and out. */
export type Auth = {
  /** Who is signed in on the device a request comes from, or nobody (null). */
  signedInFor(request: Request): Promise<SignedIn | null>;
  /** Answers a request to the sign-in endpoints under /api/auth. */
  handle(request: Request): Promise<Response>;
  /** The Parents' signed-in devices, which Player Mode is held on: Family's `devices` port. */
  devices: Devices;
};

/** An email with a magic link: sign-in content only, never anything about a Player. */
export type MagicLinkEmail = { to: string; link: string };

/** Sending email. One method per email the app sends. */
export type Email = {
  sendMagicLink(email: MagicLinkEmail): Promise<void>;
};

/** Where an error nobody expected goes: Sentry in production, a list in tests. */
export type ErrorReports = {
  report(error: unknown): void;
};

// Everything the application needs from the outside world. One group per context, typed by that
// context's own ports, plus the cross-cutting adapters. The ports a context reads from another
// context are not here: createRouter fills them with the readers that context publishes. `email`
// isn't either: only the auth adapter sends email, so it is built with one.
// main.ts passes the real adapters, tests pass in-memory fakes.
export type AppAdapters = {
  shared: SharedAdapters;
  /** Family's `devices` are the auth adapter's, wired in by createRouter. */
  family: Omit<FamilyAdapters, 'devices'>;
  library: LibraryAdapters;
  /** Training's `players` and `exercises` are Family's and Library's readers, wired in by createRouter. */
  training: OwnTrainingAdapters;
  /** Progress's `sessionRuns` and `exercises` are Training's and Library's readers, wired in by createRouter. */
  progress: OwnProgressAdapters;
  auth: Auth;
  webApp: WebApp;
  errorReports: ErrorReports;
};
