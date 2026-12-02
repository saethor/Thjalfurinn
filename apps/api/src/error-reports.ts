import * as Sentry from '@sentry/node';
import { scrubErrorReport } from '@thjalfurinn/shared';
import type { ErrorReports } from './adapters.ts';

/**
 * The real `errorReports` adapter: Sentry, in its EU region (the DSN says where). It collects
 * nothing by default (no IP, cookies or request bodies), and every event passes the
 * `scrubErrorReport` backstop before it leaves (ADR 0014, CODING_STANDARDS.md).
 */
export function createSentryErrorReports({ dsn, environment }: { dsn: string; environment: string }): ErrorReports {
  Sentry.init({
    dsn,
    environment,
    // Nothing collected by default: no identity, cookies, headers, bodies, query strings, query
    // parameters or local variables, any of which could hold a name, an email or a PIN.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      stackFrameVariables: false,
    },
    includeServerName: false,
    beforeSend: (event) => scrubErrorReport(event),
    beforeSendTransaction: (event) => scrubErrorReport(event),
    tracesSampleRate: 0,
  });
  return {
    report: (error) => {
      Sentry.captureException(error);
    },
  };
}

/** Errors only in the process log, for `SENTRY_DSN=off` (local development and tests). */
export function createLoggedErrorReports(): ErrorReports {
  return { report: (error) => console.error(error) };
}
