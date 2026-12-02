import * as Sentry from '@sentry/react';
import { scrubErrorReport } from '@thjalfurinn/shared/contract';
import type { SessionRunFacts } from './session-run/session-run.ts';

/**
 * Sends the web app's errors to Sentry, in its EU region (the DSN says where), when the build has
 * a DSN (`VITE_SENTRY_DSN`, read at build time). It collects nothing by default, has no Session
 * Replay, and every event passes the `scrubErrorReport` backstop before it leaves (ADR 0014).
 */
export function startErrorReports(): void {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    // Nothing collected by default: no identity, cookies, headers, bodies, query strings or local
    // variables, any of which could hold a name, an email or a PIN.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
    },
    // Only the browser's error handlers: no Replay, tracing or feedback widget.
    integrations: (defaults) => defaults.filter(({ name }) => name !== 'BrowserSession'),
    beforeSend: (event) => scrubErrorReport(event),
    beforeSendTransaction: (event) => scrubErrorReport(event),
    tracesSampleRate: 0,
  });
}

/** Reports an error nothing else will see, such as a failed save to the device. A no-op without a DSN. */
export function reportError(error: unknown): void {
  Sentry.captureException(error);
}

/**
 * The server refused a finished Session Run (a 4xx): it stays on the device, marked failed, and the
 * owner looks into it (ADR 0012). Its facts are internal ids, times and seconds, never a name.
 */
export function reportRejectedRun(facts: SessionRunFacts, status: number, code: string): void {
  Sentry.captureMessage('A finished Session Run was rejected', {
    level: 'error',
    tags: { status: String(status), code },
    extra: { run: facts },
  });
}
