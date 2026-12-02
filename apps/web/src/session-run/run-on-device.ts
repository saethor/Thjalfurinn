import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { formatDuration } from '@thjalfurinn/ui/lib/format';
import { type ActionDispatch, useEffect, useRef, useState } from 'react';
import { reportError } from '../error-reports.ts';
import { outboxQuery } from './outbox-store.ts';
import { hasBeenOnScreen, putOnScreen, savedRunQuery, saveFinishedRun, saveRun } from './saved-run.ts';
import { nudgeOutbox } from './sending.ts';
import {
  isRunning,
  phaseProgress,
  type SessionRun,
  type SessionRunEvent,
  secondsLeft,
  sessionRun,
  timeIsUp,
} from './session-run.ts';

// What keeps the Session Run on screen in step with the world outside React: the device's storage,
// the page's visibility, and the clock. The decisions are the reducer's (`session-run.ts`) and the
// plain functions here; the effects only call them.

export type Dispatch = ActionDispatch<[SessionRunEvent]>;

/** A run this page didn't start was left behind by a closed tab: it comes back paused. */
export function onScreen(saved: SessionRun): SessionRun {
  return hasBeenOnScreen(saved) ? saved : sessionRun(saved, { type: 'restored' });
}

/**
 * Saves the run as it is. A finished one goes to the Outbox in the same write, which then starts
 * sending; resolves true once it is safe there (ADR 0012).
 */
async function keepOnDevice(queryClient: QueryClient, run: SessionRun): Promise<boolean> {
  putOnScreen(run);
  if (run.phase !== 'finished') {
    await saveRun(run);
    return false;
  }
  await saveFinishedRun(run);
  queryClient.setQueryData(savedRunQuery.queryKey, null);
  await queryClient.invalidateQueries({ queryKey: outboxQuery.queryKey });
  nudgeOutbox(queryClient);
  return true;
}

/** Leaving the screen mid-run (the browser's back button) leaves the run paused; a finished one is saved already. */
async function leave(run: SessionRun, at: number): Promise<void> {
  const left = sessionRun(run, { type: 'paused', at });
  if (left.phase !== 'finished') await saveRun(left);
}

/**
 * Saves the run on the device as it goes. Returns whether the finished run is safe in the Outbox,
 * which the scoring screen waits for.
 */
export function useSavedOnDevice(run: SessionRun): boolean {
  const queryClient = useQueryClient();
  const latest = useRef(run);
  latest.current = run;
  const [finishedRunSafe, setFinishedRunSafe] = useState(false);

  useEffect(() => {
    keepOnDevice(queryClient, run)
      .then((safe) => setFinishedRunSafe((was) => was || safe))
      .catch(reportError);
  }, [run, queryClient]);

  useEffect(
    () => () => {
      leave(latest.current, Date.now()).catch(reportError);
    },
    [],
  );
  return finishedRunSafe;
}

/** The run pauses by itself whenever the page is hidden or the tablet sleeps. */
export function usePausedWhenHidden(dispatch: Dispatch) {
  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === 'hidden') dispatch({ type: 'hidden', at: Date.now() });
    };
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('pagehide', onHidden);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('pagehide', onHidden);
    };
  }, [dispatch]);
}

/** Once a second while running, so the saved run knows when it was last seen. */
export function useTicking(run: SessionRun, dispatch: Dispatch) {
  const running = isRunning(run);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => dispatch({ type: 'ticked', at: Date.now() }), 1000);
    return () => window.clearInterval(timer);
  }, [running, dispatch]);
}

/**
 * The countdown and the progress bar are drawn from the run's timestamps on every frame, so they
 * stay right on a slow tablet and paused time never shows. When a phase's time is up, the run is told.
 */
export function useClock(run: SessionRun, dispatch: Dispatch) {
  const time = useRef<HTMLParagraphElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let frame = 0;
    const onFrame = () => {
      const now = Date.now();
      const progress = phaseProgress(run, now);
      if (time.current) time.current.textContent = formatDuration(secondsLeft(run, now));
      if (bar.current) bar.current.style.width = `${progress * 100}%`;
      if (timeIsUp(run, now)) dispatch({ type: 'ticked', at: now });
      frame = requestAnimationFrame(onFrame);
    };
    onFrame();
    return () => cancelAnimationFrame(frame);
  }, [run, dispatch]);
  return { time, bar };
}
