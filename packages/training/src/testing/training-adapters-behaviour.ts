import { describe, expect, it } from 'vitest';
import type { OwnTrainingAdapters } from '../application/training-adapters.ts';
import type { SessionRun } from '../domain/session-run.ts';

/**
 * The Training ports' behaviour, held by the fakes and by the real adapters alike. The real
 * database keeps rows between runs, so every id here is new to the run.
 */
export function describeTrainingAdapters(name: string, make: () => OwnTrainingAdapters): void {
  describe(name, () => {
    const prefix = Math.floor(Math.random() * 0xffff_ffff)
      .toString(16)
      .padStart(8, '0');
    let made = 0;
    const newId = () => `${prefix}-0000-7000-8000-${(++made).toString().padStart(12, '0')}`;

    const run = (change: Partial<SessionRun> = {}): SessionRun => ({
      id: newId(),
      player: newId(),
      sessionId: 'fyrsta-aefing',
      intensity: 'medium',
      exercises: [
        { exerciseId: 'toe-taps', plannedSeconds: 45, doneSeconds: 45 },
        { exerciseId: 'inside-outside', plannedSeconds: 45, doneSeconds: 0 },
      ],
      startedAt: new Date('2026-03-02T17:00:00Z'),
      endedAt: new Date('2026-03-02T17:03:00Z'),
      timeZone: 'Atlantic/Reykjavik',
      ...change,
    });

    it("reads back a Player's runs after a recorded sequence, in recorded order, with every fact", async () => {
      const { sessionRuns } = make();
      const player = newId();
      const first = run({ player });
      const second = run({ player, intensity: 'hard', startedAt: new Date('2026-03-01T09:00:00Z') });
      await sessionRuns.recordOnce(first, 'parent-anna');
      await sessionRuns.recordOnce(run(), 'parent-anna');
      await sessionRuns.recordOnce(second, 'parent-anna');

      const all = await sessionRuns.ofPlayerRecordedAfter(player, 0);
      const after = await sessionRuns.ofPlayerRecordedAfter(player, all[0]?.sequence ?? 0);

      expect([all.map(({ sequence: _, ...each }) => each), after.map((each) => each.id)]).toEqual([
        [
          { ...first, parent: 'parent-anna' },
          { ...second, parent: 'parent-anna' },
        ],
        [second.id],
      ]);
    });

    it('records an id once, and answers the Parent who recorded it first', async () => {
      const { sessionRuns } = make();
      const first = run();

      const answers = [
        await sessionRuns.recordOnce(first, 'parent-anna'),
        await sessionRuns.recordOnce({ ...first, intensity: 'hard' }, 'parent-anna'),
        await sessionRuns.recordOnce(first, 'parent-bjorn'),
      ];

      expect([
        answers,
        (await sessionRuns.ofPlayerRecordedAfter(first.player, 0)).map((each) => each.intensity),
      ]).toEqual([['parent-anna', 'parent-anna', 'parent-anna'], ['medium']]);
    });

    it("finds the Player's run that started last, whatever order they were recorded in, and null before any", async () => {
      const { sessionRuns } = make();
      const player = newId();
      const latest = run({ player, intensity: 'light', startedAt: new Date('2026-03-03T08:00:00Z') });
      await sessionRuns.recordOnce(latest, 'parent-anna');
      await sessionRuns.recordOnce(run({ player, intensity: 'hard' }), 'parent-anna');

      expect([await sessionRuns.latestStartedBy(player), await sessionRuns.latestStartedBy(newId())]).toEqual([
        latest,
        null,
      ]);
    });
  });
}
