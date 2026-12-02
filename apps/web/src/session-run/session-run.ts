import { INTENSITY_SECONDS, type Intensity } from '@thjalfurinn/shared/contract';

// The Session Run player (spec #35): lead-in, then work and rest for each Exercise, until the last
// Exercise's work ends or the Player stops. One pure reducer driven by facts, each with the instant
// it happened (milliseconds since the epoch), so the countdown is derived from timestamps and paused
// time never counts. The state is plain data: it is saved on the device as it goes.

/** The lead-in after Start, previewing the first Exercise. Not work. */
export const LEAD_IN_SECONDS = 10;

/** What a Session Run is of, fixed when Start is pressed. */
export type RunPlan = {
  /** Made on the device, so sending the run twice counts once. */
  id: string;
  playerId: string;
  /** The Parent signed in when Start was pressed: the run is only ever sent under them (ADR 0012). */
  parentId: string;
  sessionId: string;
  intensity: Intensity;
  /** In Session order; a Session may repeat an Exercise. */
  exerciseIds: readonly string[];
  /** The device's IANA time zone: the run's Day is read in it. */
  timeZone: string;
};

export type Phase = 'leadIn' | 'work' | 'rest' | 'finished';

export type SessionRun = {
  plan: RunPlan;
  startedAt: number;
  phase: Phase;
  /** The Exercise being worked on, or (in the lead-in and rest) the one coming next. */
  exercise: number;
  /** Running time spent in this phase up to `runningSince` (or the pause), in milliseconds. */
  phaseElapsed: number;
  /** When the clock last started running, or null while paused. */
  runningSince: number | null;
  /** Whole seconds of work done on each Exercise. */
  doneSeconds: number[];
  /** The last instant the run was seen running or changed: a run restored from the device pauses here. */
  lastSeenAt: number;
  endedAt: number | null;
};

export type SessionRunEvent =
  /** Time passed: the frame loop or a timer looked at the clock. */
  | { type: 'ticked'; at: number }
  | { type: 'paused'; at: number }
  /** The page was hidden or the tablet slept: the run pauses by itself. */
  | { type: 'hidden'; at: number }
  | { type: 'resumed'; at: number }
  | { type: 'skipped'; at: number }
  | { type: 'stopped'; at: number }
  /** The saved run was read back after the tab was closed: it comes back paused where it was last seen. */
  | { type: 'restored' };

/** The facts of a finished run, as the server records them (ADR 0006). */
export type SessionRunFacts = {
  id: string;
  playerId: string;
  sessionId: string;
  intensity: Intensity;
  exercises: { exerciseId: string; plannedSeconds: number; doneSeconds: number }[];
  /** ISO 8601 instants. */
  startedAt: string;
  endedAt: string;
  timeZone: string;
};

/** Start was pressed at `at`: the lead-in begins. */
export function startRun(plan: RunPlan, at: number): SessionRun {
  return {
    plan,
    startedAt: at,
    phase: 'leadIn',
    exercise: 0,
    phaseElapsed: 0,
    runningSince: at,
    doneSeconds: plan.exerciseIds.map(() => 0),
    lastSeenAt: at,
    endedAt: null,
  };
}

export function sessionRun(run: SessionRun, event: SessionRunEvent): SessionRun {
  if (run.phase === 'finished') return run;
  switch (event.type) {
    case 'ticked':
      return caughtUp(run, event.at);
    case 'paused':
    case 'hidden':
      return pausedAt(caughtUp(run, event.at), event.at);
    case 'resumed':
      if (run.runningSince !== null) return run;
      return { ...run, runningSince: event.at, lastSeenAt: event.at };
    case 'skipped':
      return skipped(caughtUp(run, event.at), event.at);
    case 'stopped':
      return stopped(caughtUp(run, event.at), event.at);
    case 'restored':
      return pausedAt(run, run.lastSeenAt);
  }
}

/** How long a phase lasts, in milliseconds. */
function phaseLength(run: SessionRun): number {
  const { work, rest } = INTENSITY_SECONDS[run.plan.intensity];
  switch (run.phase) {
    case 'leadIn':
      return LEAD_IN_SECONDS * 1000;
    case 'work':
      return work * 1000;
    case 'rest':
      return rest * 1000;
    case 'finished':
      return 0;
  }
}

/** Running time spent in the current phase at `now`, in milliseconds. */
function elapsed(run: SessionRun, now: number): number {
  return run.phaseElapsed + (run.runningSince === null ? 0 : Math.max(0, now - run.runningSince));
}

/** Every phase whose time ran out by `now` has ended, so a slow tablet still keeps time. */
function caughtUp(run: SessionRun, now: number): SessionRun {
  let current = run;
  while (current.phase !== 'finished' && current.runningSince !== null) {
    const length = phaseLength(current);
    const spent = elapsed(current, now);
    if (spent < length) break;
    const endedAt = now - (spent - length);
    current = ended(current, length, endedAt);
  }
  return current.phase === 'finished' ? current : { ...current, lastSeenAt: Math.max(current.lastSeenAt, now) };
}

/** The current phase ends at `at`, after `spent` milliseconds of it, and the next one begins. */
function ended(run: SessionRun, spent: number, at: number): SessionRun {
  const running = run.runningSince === null ? null : at;
  switch (run.phase) {
    case 'leadIn':
      return { ...run, phase: 'work', phaseElapsed: 0, runningSince: running, lastSeenAt: at };
    case 'work': {
      const doneSeconds = run.doneSeconds.with(run.exercise, Math.floor(spent / 1000));
      const next = run.exercise + 1;
      if (next >= run.plan.exerciseIds.length) return finished({ ...run, doneSeconds }, at);
      return {
        ...run,
        phase: 'rest',
        exercise: next,
        doneSeconds,
        phaseElapsed: 0,
        runningSince: running,
        lastSeenAt: at,
      };
    }
    case 'rest':
      return { ...run, phase: 'work', phaseElapsed: 0, runningSince: running, lastSeenAt: at };
    case 'finished':
      return run;
  }
}

function finished(run: SessionRun, at: number): SessionRun {
  return { ...run, phase: 'finished', phaseElapsed: 0, runningSince: null, lastSeenAt: at, endedAt: at };
}

function pausedAt(run: SessionRun, at: number): SessionRun {
  if (run.phase === 'finished' || run.runningSince === null) return run;
  return { ...run, phaseElapsed: elapsed(run, at), runningSince: null, lastSeenAt: at };
}

/** Skip ends the current phase now: work counts the seconds done, rest and the lead-in go to work. */
function skipped(run: SessionRun, at: number): SessionRun {
  if (run.phase === 'finished' || run.runningSince === null) return run;
  return ended(run, elapsed(run, at), at);
}

/** Stop ends the run now: the Exercise being worked on keeps the seconds done on it. */
function stopped(run: SessionRun, at: number): SessionRun {
  if (run.phase !== 'work') return finished(run, at);
  const doneSeconds = run.doneSeconds.with(run.exercise, Math.floor(elapsed(run, at) / 1000));
  return finished({ ...run, doneSeconds }, at);
}

/**
 * A saved run when the Parent leaves Player Mode at `at`: it can't outlive the Player Mode it
 * started in, so it is stopped like any run the Player stops, with no work counted after it was
 * last seen (spec #35, story 96).
 */
export function stoppedOnLeaving(saved: SessionRun, at: number): SessionRun {
  return sessionRun(sessionRun(saved, { type: 'restored' }), { type: 'stopped', at });
}

/**
 * The facts of a finished run, or null while it runs, or when it has no completed Exercise: an
 * empty run is dropped on the device and never sent (ADR 0006).
 */
export function runFacts(run: SessionRun): SessionRunFacts | null {
  if (run.phase !== 'finished' || run.endedAt === null) return null;
  const plannedSeconds = INTENSITY_SECONDS[run.plan.intensity].work;
  const exercises = run.plan.exerciseIds.map((exerciseId, index) => ({
    exerciseId,
    plannedSeconds,
    doneSeconds: run.doneSeconds[index] ?? 0,
  }));
  if (!exercises.some(isCompleted)) return null;
  const { id, playerId, sessionId, intensity, timeZone } = run.plan;
  return {
    id,
    playerId,
    sessionId,
    intensity,
    exercises,
    startedAt: new Date(run.startedAt).toISOString(),
    endedAt: new Date(run.endedAt).toISOString(),
    timeZone,
  };
}

/**
 * Display only, for the scoring screen before the run is sent: an Exercise counts as completed once
 * at least half its time was done. The server's derivation is the one that counts (ADR 0006).
 */
export function isCompleted({ plannedSeconds, doneSeconds }: { plannedSeconds: number; doneSeconds: number }) {
  return doneSeconds * 2 >= plannedSeconds;
}

/** Display only, for the slot strip: whether the Exercise at `index` has been completed so far. */
export function completedSoFar(run: SessionRun, index: number): boolean {
  return isCompleted({
    plannedSeconds: INTENSITY_SECONDS[run.plan.intensity].work,
    doneSeconds: run.doneSeconds[index] ?? 0,
  });
}

/** Display only: the run counts once at least half its Exercises are completed. */
export function runCounted(facts: SessionRunFacts): boolean {
  return facts.exercises.filter(isCompleted).length * 2 >= facts.exercises.length;
}

/** Whole seconds left of the current phase at `now`, rounded up, so it never shows 0 while running. */
export function secondsLeft(run: SessionRun, now: number): number {
  return Math.max(0, Math.ceil((phaseLength(run) - elapsed(run, now)) / 1000));
}

/** How far through the current phase the run is at `now`, from 0 to 1. */
export function phaseProgress(run: SessionRun, now: number): number {
  const length = phaseLength(run);
  return length === 0 ? 1 : Math.min(1, elapsed(run, now) / length);
}

/** Whether the run's clock is going: not paused, and not finished. */
export function isRunning(run: SessionRun): boolean {
  return run.phase !== 'finished' && run.runningSince !== null;
}

/** Whether the running phase's time is up at `now`, so the run must be told (`ticked`). */
export function timeIsUp(run: SessionRun, now: number): boolean {
  return run.runningSince !== null && phaseProgress(run, now) >= 1;
}
