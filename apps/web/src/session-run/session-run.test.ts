import { describe, expect, it } from 'vitest';
import {
  type RunPlan,
  runFacts,
  type SessionRun,
  type SessionRunEvent,
  sessionRun,
  startRun,
  stoppedOnLeaving,
} from './session-run.ts';

// Létt: 30 seconds of work, 20 of rest, after a 10-second lead-in.
const plan: RunPlan = {
  id: '0193a5d0-0000-7000-8000-000000000001',
  playerId: 'player-sara',
  parentId: 'parent-anna',
  sessionId: 'fyrsta-aefing',
  intensity: 'light',
  exerciseIds: ['rulla', 'sola', 'rulla'],
  timeZone: 'Atlantic/Reykjavik',
};
const startedAt = Date.UTC(2026, 11, 2, 17, 0, 0);
/** `seconds` after Start was pressed. */
const at = (seconds: number) => startedAt + seconds * 1000;

const after = (...events: SessionRunEvent[]): SessionRun => events.reduce(sessionRun, startRun(plan, startedAt));
const doneSeconds = (run: SessionRun) => runFacts(run)?.exercises.map((exercise) => exercise.doneSeconds);

describe('the Session Run', () => {
  it("doesn't count the lead-in as work", () => {
    const run = after({ type: 'paused', at: at(10 + 20) }, { type: 'stopped', at: at(10 + 20) });

    expect(doneSeconds(run)).toEqual([20, 0, 0]);
  });

  it("doesn't count time while the page was hidden", () => {
    const run = after(
      { type: 'hidden', at: at(10 + 5) },
      { type: 'resumed', at: at(10 + 5 + 600) },
      { type: 'stopped', at: at(10 + 5 + 600 + 15) },
    );

    expect(doneSeconds(run)).toEqual([20, 0, 0]);
  });

  it('keeps an Exercise skipped at under half its time, with the seconds done', () => {
    const run = after({ type: 'skipped', at: at(10 + 14) }, { type: 'stopped', at: at(10 + 14) });

    expect(runFacts(run)).toBeNull();
    expect(after({ type: 'skipped', at: at(10 + 14) }).doneSeconds).toEqual([14, 0, 0]);
  });

  it('counts an Exercise skipped at half its time', () => {
    const run = after({ type: 'skipped', at: at(10 + 15) }, { type: 'stopped', at: at(10 + 15) });

    expect(doneSeconds(run)).toEqual([15, 0, 0]);
  });

  it('goes from a skipped Exercise to rest before the next one', () => {
    const run = after({ type: 'skipped', at: at(10 + 15) });

    expect(run).toMatchObject({ phase: 'rest', exercise: 1 });
  });

  it('goes straight to the next work when rest is skipped', () => {
    const run = after({ type: 'skipped', at: at(10 + 30 + 5) }, { type: 'ticked', at: at(10 + 30 + 5 + 29) });

    expect(run).toMatchObject({ phase: 'work', exercise: 1 });
  });

  it('skips the lead-in straight to the first work', () => {
    const run = after({ type: 'skipped', at: at(3) }, { type: 'stopped', at: at(3 + 30) });

    expect(doneSeconds(run)).toEqual([30, 0, 0]);
  });

  it('finishes when the last Exercise’s work runs out, even if the tablet was too slow to see it', () => {
    const run = after({ type: 'ticked', at: at(10 + 3 * 30 + 2 * 20 + 7) });

    expect(runFacts(run)).toMatchObject({
      exercises: [
        { exerciseId: 'rulla', plannedSeconds: 30, doneSeconds: 30 },
        { exerciseId: 'sola', plannedSeconds: 30, doneSeconds: 30 },
        { exerciseId: 'rulla', plannedSeconds: 30, doneSeconds: 30 },
      ],
      endedAt: new Date(at(10 + 3 * 30 + 2 * 20)).toISOString(),
    });
  });

  it('finishes when the last Exercise is skipped', () => {
    const run = after(
      { type: 'skipped', at: at(10 + 15) },
      { type: 'skipped', at: at(10 + 15) },
      { type: 'skipped', at: at(10 + 15) },
      { type: 'skipped', at: at(10 + 15) },
      { type: 'skipped', at: at(10 + 15 + 20) },
    );

    expect(runFacts(run)).toMatchObject({ endedAt: new Date(at(10 + 15 + 20)).toISOString() });
  });

  it('ends a stopped run with the Exercises done so far and the instant it stopped', () => {
    const run = after(
      { type: 'ticked', at: at(10 + 30 + 20 + 10) },
      { type: 'paused', at: at(10 + 30 + 20 + 10) },
      { type: 'stopped', at: at(10 + 30 + 20 + 10 + 120) },
    );

    expect(runFacts(run)).toEqual({
      id: plan.id,
      playerId: 'player-sara',
      sessionId: 'fyrsta-aefing',
      intensity: 'light',
      exercises: [
        { exerciseId: 'rulla', plannedSeconds: 30, doneSeconds: 30 },
        { exerciseId: 'sola', plannedSeconds: 30, doneSeconds: 10 },
        { exerciseId: 'rulla', plannedSeconds: 30, doneSeconds: 0 },
      ],
      startedAt: '2026-12-02T17:00:00.000Z',
      endedAt: new Date(at(10 + 30 + 20 + 10 + 120)).toISOString(),
      timeZone: 'Atlantic/Reykjavik',
    });
  });

  it('drops a run stopped during the lead-in', () => {
    expect(runFacts(after({ type: 'stopped', at: at(5) }))).toBeNull();
  });

  it('comes back paused where it was last seen when the tab was closed', () => {
    const saved = after({ type: 'ticked', at: at(10 + 12) });
    const restored = [
      { type: 'restored' },
      { type: 'resumed', at: at(10 + 12 + 3600) },
      { type: 'stopped', at: at(10 + 12 + 3600 + 4) },
    ] satisfies SessionRunEvent[];

    expect(doneSeconds(restored.reduce(sessionRun, saved))).toEqual([16, 0, 0]);
  });

  it('is stopped where it was last seen when the Parent leaves Player Mode', () => {
    const saved = after({ type: 'ticked', at: at(10 + 30 + 20 + 25) });

    const stopped = stoppedOnLeaving(saved, at(10 + 30 + 20 + 25 + 3600));

    expect(doneSeconds(stopped)).toEqual([30, 25, 0]);
  });
});
