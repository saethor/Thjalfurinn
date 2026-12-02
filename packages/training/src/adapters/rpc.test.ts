// The Training context's part of the contract, through the contract client, on the fakes.
import { createRouterClient } from '@orpc/server';
import { describe, expect, it } from 'vitest';
import { sessionRunsRecordedAfter } from '../application/session-runs-recorded-after.ts';
import { createTrainingFakes } from '../testing/index.ts';
import { createTrainingRouter } from './rpc.ts';

const anna = 'parent-anna';
const bjorn = 'parent-bjorn';
const sara = '0190a000-0000-7000-8000-000000000001';
const jon = '0190a000-0000-7000-8000-000000000002';
const olafur = '0190a000-0000-7000-8000-000000000003';

function training() {
  const fakes = createTrainingFakes();
  fakes.players.add(anna, sara);
  fakes.players.add(anna, jon);
  fakes.players.add(bjorn, olafur);
  fakes.exercises.add('toe-taps', 'inside-outside');
  const router = createTrainingRouter(fakes);
  /** The contract as the Parent calls it, in Player Mode for `activePlayer` or not. */
  const as = (parent: string, activePlayer: string | null = null) =>
    createRouterClient(router, {
      context: { signedIn: { parent, device: 'device-tablet', activePlayer, isAdmin: false } },
    });
  const recorded = async (player: string) => await sessionRunsRecordedAfter(fakes, player, 0);
  return { fakes, as, recorded };
}

let runs = 0;
/** A finished run of Sara's on a Monday evening in Reykjavík. */
function run(change: Partial<SessionRunInput> = {}): SessionRunInput {
  runs++;
  return {
    id: `0190b000-0000-7000-8000-${runs.toString().padStart(12, '0')}`,
    playerId: sara,
    sessionId: 'fyrsta-aefing',
    intensity: 'medium',
    exercises: [
      { exerciseId: 'toe-taps', plannedSeconds: 45, doneSeconds: 45 },
      { exerciseId: 'inside-outside', plannedSeconds: 45, doneSeconds: 10 },
    ],
    startedAt: '2026-03-02T17:00:00.000Z',
    endedAt: '2026-03-02T17:03:00.000Z',
    timeZone: 'Atlantic/Reykjavik',
    ...change,
  };
}

type SessionRunInput = Parameters<ReturnType<ReturnType<typeof training>['as']>['recordRun']>[0];

describe('recording a Session Run', () => {
  it('keeps the facts the device sent, and answers with the run id', async () => {
    const { as, recorded } = training();
    const sent = run();

    const answer = await as(anna, sara).recordRun(sent);

    expect([answer, await recorded(sara)]).toEqual([
      { runId: sent.id },
      [
        {
          id: sent.id,
          sequence: 1,
          player: sara,
          sessionId: 'fyrsta-aefing',
          intensity: 'medium',
          exercises: sent.exercises,
          startedAt: new Date('2026-03-02T17:00:00.000Z'),
          endedAt: new Date('2026-03-02T17:03:00.000Z'),
          timeZone: 'Atlantic/Reykjavik',
        },
      ],
    ]);
  });

  it('counts a run sent twice once', async () => {
    const { as, recorded } = training();
    const sent = run();
    await as(anna, sara).recordRun(sent);

    const again = await as(anna).recordRun({ ...sent, intensity: 'hard' });

    expect([again, (await recorded(sara)).map((each) => [each.id, each.intensity])]).toEqual([
      { runId: sent.id },
      [[sent.id, 'medium']],
    ]);
  });

  it("accepts a sibling's run under the same Parent, in Player Mode for another Player", async () => {
    const { as, recorded } = training();
    const jonsRun = run({ playerId: jon });

    await as(anna, sara).recordRun(jonsRun);

    expect((await recorded(jon)).map((each) => each.id)).toEqual([jonsRun.id]);
  });

  it("refuses another family's Player, and keeps nothing", async () => {
    const { as, recorded } = training();

    await expect(as(anna).recordRun(run({ playerId: olafur }))).rejects.toMatchObject({ code: 'NotYourPlayer' });
    expect(await recorded(olafur)).toEqual([]);
  });

  it("refuses an id another Parent's run already has", async () => {
    const { as } = training();
    const sent = run({ playerId: olafur });
    await as(bjorn).recordRun(sent);

    await expect(as(anna).recordRun({ ...sent, playerId: sara })).rejects.toMatchObject({ code: 'RunIdTaken' });
  });

  it('refuses an Exercise the library never had, naming it', async () => {
    const { as } = training();
    const exercises = [{ exerciseId: 'moonwalk', plannedSeconds: 45, doneSeconds: 45 }];

    await expect(as(anna).recordRun(run({ exercises }))).rejects.toMatchObject({
      code: 'UnknownExercise',
      data: { exerciseId: 'moonwalk' },
    });
  });

  it.each([
    ['more done than planned', { exercises: [{ exerciseId: 'toe-taps', plannedSeconds: 45, doneSeconds: 46 }] }],
    ['no Exercises', { exercises: [] }],
    ['a made-up time zone', { timeZone: 'Atlantis/Lost_City' }],
  ])('refuses a run with %s', async (_, change) => {
    const { as } = training();

    await expect(as(anna).recordRun(run(change))).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  // The input can't compare two fields; the domain's check is a typed error the device can tell apart.
  it('refuses a run that ends before it starts', async () => {
    const { as } = training();

    await expect(as(anna).recordRun(run({ endedAt: '2026-03-02T16:59:00.000Z' }))).rejects.toMatchObject({
      code: 'InvalidSessionRun',
      status: 400,
    });
  });
});

describe('the Intensity the start screen starts on', () => {
  it('is Miðlungs before the first run', async () => {
    const { as } = training();

    expect(await as(anna, sara).lastIntensity()).toBe('medium');
  });

  it("is that of the Player's run that started last, even when an older one synced later", async () => {
    const { as } = training();
    const tuesday = { startedAt: '2026-03-03T17:00:00.000Z', endedAt: '2026-03-03T17:05:00.000Z' };
    const wednesday = { startedAt: '2026-03-04T17:00:00.000Z', endedAt: '2026-03-04T17:05:00.000Z' };
    await as(anna, sara).recordRun(run({ intensity: 'hard', ...tuesday }));
    await as(anna, sara).recordRun(run({ intensity: 'light' }));
    await as(anna, jon).recordRun(run({ playerId: jon, intensity: 'light', ...wednesday }));

    expect(await as(anna, sara).lastIntensity()).toBe('hard');
  });

  it('is refused outside Player Mode', async () => {
    const { as } = training();

    await expect(as(anna).lastIntensity()).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
