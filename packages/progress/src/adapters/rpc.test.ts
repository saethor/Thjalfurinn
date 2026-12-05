// The Progress context's part of the contract, through the contract client, on the fakes.
import { createRouterClient } from '@orpc/server';
import { describe, expect, it } from 'vitest';
import type { RecordedRun } from '../application/progress-adapters.ts';
import { createProgressFakes } from '../testing/index.ts';
import { createProgressRouter } from './rpc.ts';

const sara = 'player-sara';
const jon = 'player-jon';

function progress() {
  const fakes = createProgressFakes();
  fakes.exercises.add(
    { id: 'toe-taps', difficulty: 'beginner', skills: ['BOL'] },
    { id: 'inside-outside', difficulty: 'intermediate', skills: ['REK', 'GAB'] },
    { id: 'cone-weave', difficulty: 'advanced', skills: ['REK', 'GAB', 'SNE'] },
  );
  const router = createProgressRouter(fakes);
  /** The contract as a tablet in Player Mode for `player` calls it. */
  const as = (player: string) =>
    createRouterClient(router, {
      context: { signedIn: { parent: 'parent-anna', device: 'device-tablet', activePlayer: player, isAdmin: false } },
    });
  /** `training` records the run: the next in the recorded sequence. */
  const recorded = (player: string, run: Partial<RecordedRun> = {}) => fakes.sessionRuns.record(player, aRun(run));
  /** The contract as `parent`, signed in and not in Player Mode, calls it. */
  const asParent = (parent: string) =>
    createRouterClient(router, {
      context: { signedIn: { parent, device: 'device-laptop', activePlayer: null, isAdmin: false } },
    });
  /** `family` has these Players for `parent`. */
  const family = (parent: string, ...players: string[]) => fakes.players.add(parent, ...players);
  /** The server's clock now reads `at`. */
  const now = (at: Date) => fakes.clock.set(at);
  return { as, asParent, family, recorded, now };
}

let runs = 0;
/** A Monday-evening run in Reykjavík at Miðlungs: both Exercises done. */
function aRun(change: Partial<RecordedRun>): Omit<RecordedRun, 'sequence'> {
  runs++;
  return {
    id: `run-${runs}`,
    intensity: 'medium',
    exercises: [
      { exerciseId: 'toe-taps', plannedSeconds: 45, doneSeconds: 45 },
      { exerciseId: 'inside-outside', plannedSeconds: 45, doneSeconds: 30 },
    ],
    startedAt: new Date('2026-03-02T17:00:00Z'),
    timeZone: 'Atlantic/Reykjavik',
    ...change,
  };
}

/** Two Advanced three-Skill Exercises at Erfitt: 432 Skill Points before the cap, so a whole Day's worth. */
const fillsTheDay = {
  intensity: 'hard',
  exercises: [
    { exerciseId: 'cone-weave', plannedSeconds: 60, doneSeconds: 60 },
    { exerciseId: 'cone-weave', plannedSeconds: 60, doneSeconds: 60 },
  ],
} as const;

const untrained = (['BOL', 'REK', 'GAB', 'SNE', 'SPY', 'VIN'] as const).map((skill) => ({ skill, rating: 0 }));

describe("a run's result on the scoring screen", () => {
  it('shows the Skill Points per Skill, and the Skill Ratings, Overall Rating and Tier before and after', async () => {
    const { as, recorded } = progress();
    const run = recorded(sara);

    expect(await as(sara).runResult({ runId: run.id })).toEqual({
      status: 'awarded',
      points: [
        { skill: 'BOL', points: 18 },
        { skill: 'REK', points: 36 },
        { skill: 'GAB', points: 36 },
      ],
      dailyCapReached: false,
      before: { skillRatings: untrained, overallRating: 0, tier: 'bronze' },
      after: {
        skillRatings: [
          { skill: 'BOL', rating: 1 },
          { skill: 'REK', rating: 2 },
          { skill: 'GAB', rating: 2 },
          { skill: 'SNE', rating: 0 },
          { skill: 'SPY', rating: 0 },
          { skill: 'VIN', rating: 0 },
        ],
        overallRating: 1,
        tier: 'bronze',
      },
      opened: null,
      weekMet: null,
    });
  });

  it('awards each run once, however often it is asked for', async () => {
    const { as, recorded } = progress();
    const run = recorded(sara);
    await as(sara).runResult({ runId: run.id });
    recorded(sara);

    const again = await as(sara).runResult({ runId: run.id });

    expect([
      again.status === 'awarded' && again.before.overallRating,
      again.status === 'awarded' && again.points,
    ]).toEqual([
      0,
      [
        { skill: 'BOL', points: 18 },
        { skill: 'REK', points: 36 },
        { skill: 'GAB', points: 36 },
      ],
    ]);
  });

  it('gives a run that syncs after its Day reached the cap what was left, and says the cap was reached', async () => {
    const { as, recorded } = progress();
    // 288 of Monday's 300, at Létt: 108 + 108 + 48 + 12 + 12.
    const light = (exerciseId: string) => ({ exerciseId, plannedSeconds: 30, doneSeconds: 30 });
    recorded(sara, {
      intensity: 'light',
      exercises: ['cone-weave', 'cone-weave', 'inside-outside', 'toe-taps', 'toe-taps'].map(light),
      startedAt: new Date('2026-03-02T18:00:00Z'),
    });
    // Monday morning's run, synced in the evening: 12 of its 18 for Boltastjórn, nothing for the rest.
    const late = recorded(sara, { startedAt: new Date('2026-03-02T08:00:00Z') });

    const result = await as(sara).runResult({ runId: late.id });

    expect(result).toMatchObject({ points: [{ skill: 'BOL', points: 12 }], dailyCapReached: true });
  });

  it('counts a late run on the Day it started, in its own time zone, not the Day it synced', async () => {
    const { as, recorded } = progress();
    recorded(sara, { ...fillsTheDay, startedAt: new Date('2026-03-03T17:00:00Z') });
    // Monday 22:00 in New York, which was already Tuesday in Reykjavík, where Tuesday's cap is reached.
    const late = recorded(sara, { startedAt: new Date('2026-03-03T03:00:00Z'), timeZone: 'America/New_York' });

    const result = await as(sara).runResult({ runId: late.id });

    expect(result).toMatchObject({
      points: [
        { skill: 'BOL', points: 18 },
        { skill: 'REK', points: 36 },
        { skill: 'GAB', points: 36 },
      ],
      dailyCapReached: false,
    });
  });

  it('shows the Tier changing only on the run that crossed a threshold', async () => {
    const { as, recorded } = progress();
    for (const day of ['02', '03', '04']) {
      recorded(sara, { ...fillsTheDay, startedAt: new Date(`2026-03-${day}T17:00:00Z`) });
    }
    const crossing = recorded(sara, { ...fillsTheDay, startedAt: new Date('2026-03-05T17:00:00Z') });
    const after = recorded(sara, { startedAt: new Date('2026-03-06T17:00:00Z') });

    const tiers = await Promise.all(
      [crossing, after].map(async (run) => {
        const result = await as(sara).runResult({ runId: run.id });
        return result.status === 'awarded' ? [result.before.tier, result.after.tier] : result.status;
      }),
    );

    expect(tiers).toEqual([
      ['bronze', 'silver'],
      ['silver', 'silver'],
    ]);
  });

  it("is RunNotFound for a sibling's run, and for a run never recorded", async () => {
    const { as, recorded } = progress();
    const jonsRun = recorded(jon);

    await expect(as(sara).runResult({ runId: jonsRun.id })).rejects.toMatchObject({ code: 'RunNotFound' });
    await expect(as(sara).runResult({ runId: 'run-never' })).rejects.toMatchObject({ code: 'RunNotFound' });
  });

  it('is refused outside Player Mode', async () => {
    const { recorded } = progress();
    const run = recorded(sara);
    const parent = createRouterClient(createProgressRouter(createProgressFakes()), {
      context: { signedIn: { parent: 'parent-anna', device: 'device-tablet', activePlayer: null, isAdmin: false } },
    });

    await expect(parent.runResult({ runId: run.id })).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});

describe("the Player's own Player Card", () => {
  it('shows a new Player at Brons with every Rating at 0, and 1000 Skill Points to Silfur', async () => {
    const { as } = progress();

    expect(await as(sara).playerCard()).toEqual({
      skills: untrained.map(({ skill }) => ({ skill, points: 0, rating: 0 })),
      overallRating: 0,
      tier: 'bronze',
      totalPoints: 0,
      nextThreshold: 1000,
    });
  });

  it("awards the Player's recorded runs first, and counts only the Player's own", async () => {
    const { as, recorded } = progress();
    recorded(sara);
    recorded(jon, fillsTheDay);

    expect(await as(sara).playerCard()).toEqual({
      skills: [
        { skill: 'BOL', points: 18, rating: 1 },
        { skill: 'REK', points: 36, rating: 2 },
        { skill: 'GAB', points: 36, rating: 2 },
        { skill: 'SNE', points: 0, rating: 0 },
        { skill: 'SPY', points: 0, rating: 0 },
        { skill: 'VIN', points: 0, rating: 0 },
      ],
      overallRating: 1,
      tier: 'bronze',
      totalPoints: 90,
      nextThreshold: 1000,
    });
  });

  it('is refused outside Player Mode', async () => {
    const parent = createRouterClient(createProgressRouter(createProgressFakes()), {
      context: { signedIn: { parent: 'parent-anna', device: 'device-tablet', activePlayer: null, isAdmin: false } },
    });

    await expect(parent.playerCard()).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});

const reykjavik = { timeZone: 'Atlantic/Reykjavik' };

describe("the Player's open Difficulties on the scoreboard", () => {
  it('opens only Byrjandi for a new Player, with Miðstig next at 3 Trained Days', async () => {
    const { as } = progress();

    expect((await as(sara).scoreboard(reykjavik)).difficulties).toEqual({
      open: 'beginner',
      trainedDays: 0,
      next: { difficulty: 'intermediate', threshold: 3, spanFrom: 0 },
    });
  });

  it('opens Miðstig on the 3rd Trained Day and Framhald on the 10th, counting Framhald from 3', async () => {
    const { as, recorded } = progress();
    const after = async (days: number[]) => {
      for (const day of days) recorded(sara, { startedAt: march(day) });
      return (await as(sara).scoreboard(reykjavik)).difficulties;
    };

    expect([await after([2, 3]), await after([4]), await after([5, 6, 7, 8, 9, 10]), await after([11])]).toEqual([
      { open: 'beginner', trainedDays: 2, next: { difficulty: 'intermediate', threshold: 3, spanFrom: 0 } },
      { open: 'intermediate', trainedDays: 3, next: { difficulty: 'advanced', threshold: 10, spanFrom: 3 } },
      { open: 'intermediate', trainedDays: 9, next: { difficulty: 'advanced', threshold: 10, spanFrom: 3 } },
      { open: 'advanced', trainedDays: 10, next: null },
    ]);
  });

  it('counts several runs on one Day once', async () => {
    const { as, recorded } = progress();
    recorded(sara, { startedAt: new Date('2026-03-02T09:00:00Z') });
    recorded(sara, { startedAt: new Date('2026-03-02T17:00:00Z') });

    expect((await as(sara).scoreboard(reykjavik)).difficulties.trainedDays).toBe(1);
  });

  it("doesn't count a Day whose only run wasn't completed", async () => {
    const { as, recorded } = progress();
    recorded(sara, {
      exercises: [
        { exerciseId: 'toe-taps', plannedSeconds: 45, doneSeconds: 45 },
        { exerciseId: 'inside-outside', plannedSeconds: 45, doneSeconds: 10 },
        { exerciseId: 'inside-outside', plannedSeconds: 45, doneSeconds: 0 },
      ],
    });

    expect((await as(sara).scoreboard(reykjavik)).difficulties.trainedDays).toBe(0);
  });

  it('still counts a Day that reached the Daily Cap', async () => {
    const { as, recorded } = progress();
    for (const day of [2, 3, 4]) recorded(sara, { ...fillsTheDay, startedAt: march(day) });

    expect((await as(sara).scoreboard(reykjavik)).difficulties).toMatchObject({ open: 'intermediate', trainedDays: 3 });
  });

  it('counts a run that synced late on its own Day', async () => {
    const { as, recorded } = progress();
    recorded(sara, { startedAt: march(4) });
    recorded(sara, { startedAt: march(3) });
    recorded(sara, { startedAt: march(4) });
    // Monday 22:00 in New York: Tuesday in Reykjavík, but Monday where it was run.
    recorded(sara, { startedAt: new Date('2026-03-03T03:00:00Z'), timeZone: 'America/New_York' });

    expect((await as(sara).scoreboard(reykjavik)).difficulties).toMatchObject({ open: 'intermediate', trainedDays: 3 });
  });

  it("counts only the Player's own runs", async () => {
    const { as, recorded } = progress();
    for (const day of [2, 3, 4]) recorded(jon, { startedAt: march(day) });

    expect((await as(sara).scoreboard(reykjavik)).difficulties).toMatchObject({ open: 'beginner', trainedDays: 0 });
  });

  it('is refused outside Player Mode', async () => {
    const parent = createRouterClient(createProgressRouter(createProgressFakes()), {
      context: { signedIn: { parent: 'parent-anna', device: 'device-tablet', activePlayer: null, isAdmin: false } },
    });

    await expect(parent.scoreboard(reykjavik)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});

describe("the Player's week on the scoreboard", () => {
  it("starts a new Player's week at 0 of the goal of 3, not met, with no weeks met", async () => {
    const { as, now } = progress();
    now(march(5));

    const { week, weeksMet } = await as(sara).scoreboard(reykjavik);

    expect({ week, weeksMet }).toEqual({
      week: { monday: '2026-03-02', trainedDays: [], goal: 3, met: false },
      weeksMet: 0,
    });
  });

  it("shows this week's Trained Days, and meets the week on the 3rd", async () => {
    const { as, recorded, now } = progress();
    now(march(6));
    recorded(sara, { startedAt: march(1) });
    for (const day of [2, 4]) recorded(sara, { startedAt: march(day) });
    const before = (await as(sara).scoreboard(reykjavik)).week;
    recorded(sara, { startedAt: march(6) });

    expect([before, (await as(sara).scoreboard(reykjavik)).week]).toEqual([
      { monday: '2026-03-02', trainedDays: ['2026-03-02', '2026-03-04'], goal: 3, met: false },
      { monday: '2026-03-02', trainedDays: ['2026-03-02', '2026-03-04', '2026-03-06'], goal: 3, met: true },
    ]);
  });

  it('keeps counting past the goal', async () => {
    const { as, recorded, now } = progress();
    now(march(8));
    for (const day of [2, 3, 4, 5, 6]) recorded(sara, { startedAt: march(day) });

    expect((await as(sara).scoreboard(reykjavik)).week).toMatchObject({ trainedDays: { length: 5 }, met: true });
  });

  it('counts several runs on one Day once', async () => {
    const { as, recorded, now } = progress();
    now(march(6));
    for (const hour of ['09', '12', '17']) recorded(sara, { startedAt: new Date(`2026-03-02T${hour}:00:00Z`) });
    recorded(sara, { startedAt: march(3) });

    expect((await as(sara).scoreboard(reykjavik)).week).toMatchObject({
      trainedDays: ['2026-03-02', '2026-03-03'],
      met: false,
    });
  });

  it('starts again at 0 on Monday, saying nothing of last week', async () => {
    const { as, recorded, now } = progress();
    for (const day of [3, 5]) recorded(sara, { startedAt: march(day) });
    now(new Date('2026-03-09T08:00:00Z'));

    expect(await as(sara).scoreboard(reykjavik)).toMatchObject({
      week: { monday: '2026-03-09', trainedDays: [], goal: 3, met: false },
      weeksMet: 0,
    });
  });

  it('lands a run that synced late in its own week, where it can meet a week that has ended', async () => {
    const { as, recorded, now } = progress();
    now(march(10));
    for (const day of [2, 3]) recorded(sara, { startedAt: march(day) });
    recorded(sara, { startedAt: march(10) });
    // Last Sunday's run, sent on Tuesday.
    recorded(sara, { startedAt: march(8) });

    expect(await as(sara).scoreboard(reykjavik)).toMatchObject({
      week: { monday: '2026-03-09', trainedDays: ['2026-03-10'], met: false },
      weeksMet: 1,
    });
  });

  it('lands a run started on Monday in another time zone in the new week', async () => {
    const { as, recorded, now } = progress();
    now(march(10));
    // Monday 00:30 in Oslo, while it was still Sunday in Reykjavík.
    recorded(sara, { startedAt: new Date('2026-03-08T23:30:00Z'), timeZone: 'Europe/Oslo' });

    expect((await as(sara).scoreboard(reykjavik)).week.trainedDays).toEqual(['2026-03-09']);
  });

  it("shows the week of today in the device's time zone", async () => {
    const { as, now } = progress();
    // Sunday 23:30 in Reykjavík, Monday 00:30 in Oslo.
    now(new Date('2026-03-08T23:30:00Z'));

    const weeks = await Promise.all(
      ['Atlantic/Reykjavik', 'Europe/Oslo'].map(
        async (timeZone) => (await as(sara).scoreboard({ timeZone })).week.monday,
      ),
    );

    expect(weeks).toEqual(['2026-03-02', '2026-03-09']);
  });

  it('counts only the weeks that were met in weeks met', async () => {
    const { as, recorded, now } = progress();
    now(april(1));
    for (const day of [2, 4, 6]) recorded(sara, { startedAt: march(day) });
    for (const day of [9, 10]) recorded(sara, { startedAt: march(day) });
    for (const day of [23, 24, 25, 26]) recorded(sara, { startedAt: march(day) });

    expect((await as(sara).scoreboard(reykjavik)).weeksMet).toBe(2);
  });
});

/** 17:00 in Reykjavík on that day of April 2026. */
function april(day: number): Date {
  return new Date(`2026-04-${String(day).padStart(2, '0')}T17:00:00Z`);
}

describe('the Difficulty a run opened, on its scoring screen', () => {
  /** Each run's `opened`, in the order given. */
  const openedBy = async ({ as }: Pick<ReturnType<typeof progress>, 'as'>, runIds: string[]) =>
    await Promise.all(
      runIds.map(async (runId) => {
        const result = await as(sara).runResult({ runId });
        return result.status === 'awarded' ? result.opened : result.status;
      }),
    );

  it('reports Miðstig on the run of the 3rd Trained Day and Framhald on the 10th, and nothing on the others', async () => {
    const { as, recorded } = progress();
    const runIds = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((day) => recorded(sara, { startedAt: march(day) }).id);

    expect(await openedBy({ as }, runIds)).toEqual([
      null,
      null,
      'intermediate',
      null,
      null,
      null,
      null,
      null,
      null,
      'advanced',
      null,
    ]);
  });

  it('reports nothing for a second run on a Day already trained', async () => {
    const { as, recorded } = progress();
    recorded(sara, { startedAt: march(2) });
    recorded(sara, { startedAt: march(3) });
    const third = recorded(sara, { startedAt: new Date('2026-03-04T09:00:00Z') });
    const again = recorded(sara, { startedAt: new Date('2026-03-04T17:00:00Z') });

    expect(await openedBy({ as }, [third.id, again.id])).toEqual(['intermediate', null]);
  });

  it('judges a run that synced late in recorded order, not by its Day', async () => {
    const { as, recorded } = progress();
    recorded(sara, { startedAt: march(3) });
    recorded(sara, { startedAt: march(4) });
    const third = recorded(sara, { startedAt: march(5) });
    // Monday's run, recorded after Thursday's: a 4th Trained Day by the time it arrived.
    const late = recorded(sara, { startedAt: march(2) });

    expect(await openedBy({ as }, [third.id, late.id])).toEqual(['intermediate', null]);
  });

  it('reports nothing for a Difficulty the Parent had already opened, and still what they had not', async () => {
    const { as, asParent, family, recorded } = progress();
    family('parent-anna', sara);
    await asParent('parent-anna').setOpenedUpTo({ playerId: sara, openedUpTo: 'intermediate' });
    const runIds = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((day) => recorded(sara, { startedAt: march(day) }).id);

    const opened = await openedBy({ as }, runIds);

    expect([opened[2], opened[9]]).toEqual([null, 'advanced']);
  });
});

describe("the Parent's view of each of their Players", () => {
  it("gives every one of the Parent's Players their scoreboard and settings, and never another family's", async () => {
    const { asParent, family, recorded, now } = progress();
    family('parent-anna', sara, jon);
    family('parent-bjorn', 'player-other');
    now(march(6));
    for (const day of [2, 3, 4]) recorded(sara, { startedAt: march(day) });
    recorded('player-other', { startedAt: march(5) });

    expect(await asParent('parent-anna').familyProgress(reykjavik)).toEqual([
      {
        playerId: sara,
        week: { monday: '2026-03-02', trainedDays: ['2026-03-02', '2026-03-03', '2026-03-04'], goal: 3, met: true },
        weeksMet: 1,
        difficulties: {
          open: 'intermediate',
          trainedDays: 3,
          next: { difficulty: 'advanced', threshold: 10, spanFrom: 3 },
        },
        settings: {
          weeklyGoal: { thisWeek: 3, current: 3, pending: null },
          openedUpTo: 'none',
          thresholds: { intermediate: 3, advanced: 10 },
          earned: {
            open: 'intermediate',
            trainedDays: 3,
            next: { difficulty: 'advanced', threshold: 10, spanFrom: 3 },
          },
        },
      },
      {
        playerId: jon,
        week: { monday: '2026-03-02', trainedDays: [], goal: 3, met: false },
        weeksMet: 0,
        difficulties: {
          open: 'beginner',
          trainedDays: 0,
          next: { difficulty: 'intermediate', threshold: 3, spanFrom: 0 },
        },
        settings: {
          weeklyGoal: { thisWeek: 3, current: 3, pending: null },
          openedUpTo: 'none',
          thresholds: { intermediate: 3, advanced: 10 },
          earned: { open: 'beginner', trainedDays: 0, next: { difficulty: 'intermediate', threshold: 3, spanFrom: 0 } },
        },
      },
    ]);
  });

  it("gives the Parent's setting, beside what training alone opened and where training opens each", async () => {
    const { asParent, family, recorded } = progress();
    family('parent-anna', sara, jon);
    for (const day of [2, 3, 4]) recorded(sara, { startedAt: march(day) });
    await asParent('parent-anna').setOpenedUpTo({ playerId: sara, openedUpTo: 'advanced' });

    const [saras, jons] = await asParent('parent-anna').familyProgress(reykjavik);

    expect([saras?.difficulties.open, saras?.settings, jons?.settings.openedUpTo]).toMatchObject([
      'advanced',
      {
        openedUpTo: 'advanced',
        earned: { open: 'intermediate', trainedDays: 3 },
        thresholds: { intermediate: 3, advanced: 10 },
      },
      'none',
    ]);
  });

  it('is refused in Player Mode', async () => {
    const { as, family } = progress();
    family('parent-anna', sara);

    await expect(as(sara).familyProgress(reykjavik)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});

describe('the week a run met, on its scoring screen', () => {
  /** Each run's `weekMet`, in the order given. */
  const weekMetBy = async ({ as }: Pick<ReturnType<typeof progress>, 'as'>, runIds: string[]) =>
    await Promise.all(
      runIds.map(async (runId) => {
        const result = await as(sara).runResult({ runId });
        return result.status === 'awarded' ? result.weekMet : result.status;
      }),
    );

  it("reports the week's Monday on the run of its 3rd Trained Day, and nothing on the runs after", async () => {
    const { as, recorded } = progress();
    const runIds = [2, 4, 6, 7, 9].map((day) => recorded(sara, { startedAt: march(day) }).id);

    expect(await weekMetBy({ as }, runIds)).toEqual([null, null, '2026-03-02', null, null]);
  });

  it('reports nothing for a second run on the Day that met the week', async () => {
    const { as, recorded } = progress();
    recorded(sara, { startedAt: march(2) });
    recorded(sara, { startedAt: march(3) });
    const meeting = recorded(sara, { startedAt: new Date('2026-03-04T09:00:00Z') });
    const again = recorded(sara, { startedAt: new Date('2026-03-04T17:00:00Z') });

    expect(await weekMetBy({ as }, [meeting.id, again.id])).toEqual(['2026-03-02', null]);
  });

  it("reports nothing for a run that wasn't completed", async () => {
    const { as, recorded } = progress();
    recorded(sara, { startedAt: march(2) });
    recorded(sara, { startedAt: march(3) });
    const stopped = recorded(sara, {
      startedAt: march(4),
      exercises: [
        { exerciseId: 'toe-taps', plannedSeconds: 45, doneSeconds: 5 },
        { exerciseId: 'inside-outside', plannedSeconds: 45, doneSeconds: 5 },
      ],
    });

    expect(await weekMetBy({ as }, [stopped.id])).toEqual([null]);
  });

  it('reports a run that synced late and met a week that has ended', async () => {
    const { as, recorded, now } = progress();
    now(march(10));
    for (const day of [2, 3]) recorded(sara, { startedAt: march(day) });
    recorded(sara, { startedAt: march(10) });
    // Last Sunday's run, sent on Tuesday.
    const late = recorded(sara, { startedAt: march(8) });

    expect(await weekMetBy({ as }, [late.id])).toEqual(['2026-03-02']);
  });
});

describe("the Parent's setting for how far a Player's Difficulties are open", () => {
  it('opens the Difficulties in order, up to the one chosen', async () => {
    const { as, asParent, family } = progress();
    family('parent-anna', sara);
    const openedUpTo = async (setting: 'none' | 'intermediate' | 'advanced') => {
      await asParent('parent-anna').setOpenedUpTo({ playerId: sara, openedUpTo: setting });
      return (await as(sara).scoreboard(reykjavik)).difficulties;
    };

    expect([await openedUpTo('intermediate'), await openedUpTo('advanced'), await openedUpTo('none')]).toEqual([
      { open: 'intermediate', trainedDays: 0, next: { difficulty: 'advanced', threshold: 10, spanFrom: 3 } },
      { open: 'advanced', trainedDays: 0, next: null },
      { open: 'beginner', trainedDays: 0, next: { difficulty: 'intermediate', threshold: 3, spanFrom: 0 } },
    ]);
  });

  it('leaves the Trained Days alone, so Framhald still opens on the 10th after Miðstig was opened by hand', async () => {
    const { as, asParent, family, recorded } = progress();
    family('parent-anna', sara);
    recorded(sara, { startedAt: march(2) });
    await asParent('parent-anna').setOpenedUpTo({ playerId: sara, openedUpTo: 'intermediate' });
    const after = async (days: number[]) => {
      for (const day of days) recorded(sara, { startedAt: march(day) });
      return (await as(sara).scoreboard(reykjavik)).difficulties;
    };

    expect([await after([]), await after([3, 4, 5, 6, 7, 8, 9, 10]), await after([11])]).toEqual([
      { open: 'intermediate', trainedDays: 1, next: { difficulty: 'advanced', threshold: 10, spanFrom: 3 } },
      { open: 'intermediate', trainedDays: 9, next: { difficulty: 'advanced', threshold: 10, spanFrom: 3 } },
      { open: 'advanced', trainedDays: 10, next: null },
    ]);
  });

  it('never closes what training opened when the Parent lowers it', async () => {
    const { as, asParent, family, recorded } = progress();
    family('parent-anna', sara);
    await asParent('parent-anna').setOpenedUpTo({ playerId: sara, openedUpTo: 'advanced' });
    for (const day of [2, 3, 4]) recorded(sara, { startedAt: march(day) });

    await asParent('parent-anna').setOpenedUpTo({ playerId: sara, openedUpTo: 'none' });

    expect((await as(sara).scoreboard(reykjavik)).difficulties).toEqual({
      open: 'intermediate',
      trainedDays: 3,
      next: { difficulty: 'advanced', threshold: 10, spanFrom: 3 },
    });
  });

  it("refuses another family's Player, and changes nothing for them", async () => {
    const { as, asParent, family } = progress();
    family('parent-anna', sara);
    family('parent-bjorn', jon);

    await expect(
      asParent('parent-bjorn').setOpenedUpTo({ playerId: sara, openedUpTo: 'advanced' }),
    ).rejects.toMatchObject({ code: 'NotYourPlayer' });
    expect((await as(sara).scoreboard(reykjavik)).difficulties.open).toBe('beginner');
  });

  it('is refused in Player Mode', async () => {
    const { as, family } = progress();
    family('parent-anna', sara);

    await expect(as(sara).setOpenedUpTo({ playerId: sara, openedUpTo: 'advanced' })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });
});

describe('the Weekly Goal a Parent sets', () => {
  it('counts a lowered goal this week, which can meet the week at once', async () => {
    const { as, asParent, family, recorded, now } = progress();
    family('parent-anna', sara);
    now(march(5));
    for (const day of [2, 3]) recorded(sara, { startedAt: march(day) });

    await asParent('parent-anna').setWeeklyGoal({ playerId: sara, goal: 2, ...reykjavik });

    expect(await as(sara).scoreboard(reykjavik)).toMatchObject({ week: { goal: 2, met: true }, weeksMet: 1 });
  });

  it('keeps a raise pending until next Monday, then counts it', async () => {
    const { as, asParent, family, now } = progress();
    family('parent-anna', sara);
    now(march(4));
    await asParent('parent-anna').setWeeklyGoal({ playerId: sara, goal: 5, ...reykjavik });
    const thisWeek = await asParent('parent-anna').familyProgress(reykjavik);
    now(march(9));

    expect([
      thisWeek[0]?.settings.weeklyGoal,
      (await asParent('parent-anna').familyProgress(reykjavik))[0]?.settings.weeklyGoal,
      (await as(sara).scoreboard(reykjavik)).week.goal,
    ]).toEqual([{ thisWeek: 3, current: 5, pending: 5 }, { thisWeek: 5, current: 5, pending: null }, 5]);
  });

  it('judges a week against the lowest goal it had, and lets later weeks keep theirs', async () => {
    const { as, asParent, family, recorded, now } = progress();
    family('parent-anna', sara);
    for (const day of [2, 3]) recorded(sara, { startedAt: march(day) });
    for (const day of [9, 10]) recorded(sara, { startedAt: march(day) });
    now(march(4));
    await asParent('parent-anna').setWeeklyGoal({ playerId: sara, goal: 2, ...reykjavik });
    now(march(5));
    await asParent('parent-anna').setWeeklyGoal({ playerId: sara, goal: 4, ...reykjavik });
    now(march(11));

    // The week of March 2 had 3 then 2 then 4: its goal is 2. The week of March 9 starts at 4.
    expect(await as(sara).scoreboard(reykjavik)).toMatchObject({ week: { goal: 4, met: false }, weeksMet: 1 });
  });

  it('keeps a met week met after a raise', async () => {
    const { as, asParent, family, recorded, now } = progress();
    family('parent-anna', sara);
    now(march(6));
    const runIds = [2, 3, 4].map((day) => recorded(sara, { startedAt: march(day) }).id);

    await asParent('parent-anna').setWeeklyGoal({ playerId: sara, goal: 6, ...reykjavik });
    const result = await as(sara).runResult({ runId: runIds[2] ?? '' });

    expect([await as(sara).scoreboard(reykjavik), result.status === 'awarded' && result.weekMet]).toMatchObject([
      { week: { goal: 3, met: true }, weeksMet: 1 },
      '2026-03-02',
    ]);
  });

  it("judges the run that met the week against the week's lowered goal", async () => {
    const { as, asParent, family, recorded, now } = progress();
    family('parent-anna', sara);
    now(march(2));
    await asParent('parent-anna').setWeeklyGoal({ playerId: sara, goal: 1, ...reykjavik });
    const first = recorded(sara, { startedAt: march(2) });

    expect(await as(sara).runResult({ runId: first.id })).toMatchObject({ weekMet: '2026-03-02' });
  });

  it('puts a change in the week of its Day in the Parent device’s time zone', async () => {
    const { asParent, family, now } = progress();
    family('parent-anna', sara);
    // Sunday 23:30 in Reykjavík, Monday 00:30 in Oslo: a raise made in Oslo counts from that Monday.
    now(new Date('2026-03-08T23:30:00Z'));
    await asParent('parent-anna').setWeeklyGoal({ playerId: sara, goal: 5, timeZone: 'Europe/Oslo' });

    expect((await asParent('parent-anna').familyProgress({ timeZone: 'Europe/Oslo' }))[0]?.settings.weeklyGoal).toEqual(
      {
        thisWeek: 3,
        current: 5,
        pending: 5,
      },
    );
  });

  it("lets any of the Player's Parents change it, and the latest change wins", async () => {
    const { asParent, family, now } = progress();
    family('parent-anna', sara);
    family('parent-bjorn', sara);
    now(march(4));
    await asParent('parent-anna').setWeeklyGoal({ playerId: sara, goal: 5, ...reykjavik });
    now(march(5));
    await asParent('parent-bjorn').setWeeklyGoal({ playerId: sara, goal: 4, ...reykjavik });

    expect((await asParent('parent-anna').familyProgress(reykjavik))[0]?.settings.weeklyGoal).toEqual({
      thisWeek: 3,
      current: 4,
      pending: 4,
    });
  });

  it("refuses another family's Player with NotYourPlayer, and changes nothing", async () => {
    const { as, asParent, family } = progress();
    family('parent-anna', sara);
    family('parent-bjorn', 'player-other');

    await expect(
      asParent('parent-bjorn').setWeeklyGoal({ playerId: sara, goal: 1, ...reykjavik }),
    ).rejects.toMatchObject({ code: 'NotYourPlayer' });
    expect((await as(sara).scoreboard(reykjavik)).week.goal).toBe(3);
  });

  it('refuses a goal outside 1 to 7', async () => {
    const { asParent, family } = progress();
    family('parent-anna', sara);

    await expect(
      Promise.allSettled(
        [0, 8].map(async (goal) => await asParent('parent-anna').setWeeklyGoal({ playerId: sara, goal, ...reykjavik })),
      ),
    ).resolves.toMatchObject([
      { status: 'rejected', reason: { code: 'BAD_REQUEST' } },
      { status: 'rejected', reason: { code: 'BAD_REQUEST' } },
    ]);
  });

  it('is refused in Player Mode', async () => {
    const { as, family } = progress();
    family('parent-anna', sara);

    await expect(as(sara).setWeeklyGoal({ playerId: sara, goal: 1, ...reykjavik })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });
});

/** 17:00 in Reykjavík on that day of March 2026. */
function march(day: number): Date {
  return new Date(`2026-03-${String(day).padStart(2, '0')}T17:00:00Z`);
}
