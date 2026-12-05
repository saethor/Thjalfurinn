import type { ParentId, PlayerId } from '@thjalfurinn/shared';
import { describe, expect, it } from 'vitest';
import type { OwnProgressAdapters, ParentsPlayers } from '../application/progress-adapters.ts';
import type { RunAward } from '../domain/standing.ts';

/**
 * The Progress ports' behaviour, held by the fakes and by the real adapters alike. The real
 * database keeps rows between runs, so every id here is new to the run.
 */
export function describeProgressAdapters(
  name: string,
  make: () => Pick<OwnProgressAdapters, 'awards' | 'weeklyGoals' | 'openedUpTo'>,
): void {
  describe(name, () => {
    const prefix = Math.floor(Math.random() * 0xffff_ffff)
      .toString(16)
      .padStart(8, '0');
    let made = 0;
    const newId = () => `${prefix}-0000-7000-8000-${(++made).toString().padStart(12, '0')}`;

    const award = (sequence: number, change: Partial<RunAward> = {}): RunAward => ({
      runId: newId(),
      sequence,
      day: '2026-03-02',
      points: new Map([
        ['GAB', 36],
        ['BOL', 18],
      ]),
      dailyCapReached: false,
      ...change,
    });

    it("reads back a Player's awards in recorded order, with their Skills' order, and the last awarded sequence", async () => {
      const { awards } = make();
      const player = newId();
      const first = award(3, { points: new Map() });
      const second = award(7, { day: '2026-03-03', dailyCapReached: true });
      await awards.add(player, 0, [first]);
      await awards.add(player, 3, [second]);
      await awards.add(newId(), 0, [award(8)]);

      expect([await awards.ofPlayer(player), await awards.lastAwardedSequence(player)]).toEqual([[first, second], 7]);
    });

    it('starts a Player at sequence 0 with no awards', async () => {
      const { awards } = make();
      const player = newId();

      expect([await awards.ofPlayer(player), await awards.lastAwardedSequence(player)]).toEqual([[], 0]);
    });

    it('stores nothing when the last awarded sequence has moved on since `from`', async () => {
      const { awards } = make();
      const player = newId();
      const first = award(1);
      await awards.add(player, 0, [first]);

      const stored = await awards.add(player, 0, [award(2)]);

      expect([stored, await awards.ofPlayer(player), await awards.lastAwardedSequence(player)]).toEqual([
        false,
        [first],
        1,
      ]);
    });

    it("reads back a Player's Weekly Goal changes in the order they were made, and none for another Player", async () => {
      const { weeklyGoals } = make();
      const player = newId();
      const lowered = { goal: 2, at: new Date('2026-03-04T09:00:00Z'), day: '2026-03-04' };
      const raised = { goal: 5, at: new Date('2026-03-08T23:30:00Z'), day: '2026-03-09' };
      await weeklyGoals.add(player, lowered);
      await weeklyGoals.add(player, raised);

      expect([await weeklyGoals.changesOf(player), await weeklyGoals.changesOf(newId())]).toEqual([
        [lowered, raised],
        [],
      ]);
    });

    it('reads back a Player\'s latest "opened up to", and `none` before any change', async () => {
      const { openedUpTo } = make();
      const player = newId();
      const before = await openedUpTo.latest(player);
      await openedUpTo.add(player, 'advanced', new Date('2026-03-02T17:00:00Z'));
      await openedUpTo.add(player, 'intermediate', new Date('2026-03-03T17:00:00Z'));
      await openedUpTo.add(newId(), 'advanced', new Date('2026-03-04T17:00:00Z'));

      expect([before, await openedUpTo.latest(player)]).toEqual(['none', 'intermediate']);
    });
  });
}

/**
 * `family`'s Players of a Parent, as Progress reads them, held by the fake and by the reader
 * apps/api wires in alike. `addPlayer` gives the Parent a new Player and says its id. The real
 * database keeps rows between runs, so every Parent here is new to the run.
 */
export function describeParentsPlayers(
  name: string,
  make: () => { players: ParentsPlayers; addPlayer(parent: ParentId): Promise<PlayerId> },
): void {
  describe(name, () => {
    const run = Math.random().toString(36).slice(2, 10);
    let parents = 0;
    const newParent = () => `parent-${run}-${++parents}`;

    it("lists the ids of a Parent's Players oldest first, and none of another Parent's", async () => {
      const { players, addPlayer } = make();
      const anna = newParent();
      const first = await addPlayer(anna);
      const second = await addPlayer(anna);
      await addPlayer(newParent());

      expect([await players.ofParent(anna), await players.ofParent(newParent())]).toEqual([[first, second], []]);
    });
  });
}
