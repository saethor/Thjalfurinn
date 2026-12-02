// A Session Run across contexts, as the app is put together: `training` records it, `progress`
// awards it through `training`'s and `library`'s readers (ADR 0016).
import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import type { ContractRouterClient } from '@orpc/contract';
import type { Contract } from '@thjalfurinn/contract';
import { describe, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './testing.ts';

/** Signs in with the link emailed to `email`, and returns the contract as that device calls it. */
async function signedIn(testApp: TestApp, email: string): Promise<ContractRouterClient<Contract>> {
  await testApp.app.request('http://localhost:4000/api/auth/sign-in/magic-link', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-real-ip': '203.0.113.1' },
    body: JSON.stringify({ email, callbackURL: '/' }),
  });
  const link = testApp.emails.findLast((sent) => sent.to === email)?.link;
  if (link === undefined) throw new Error(`No link was emailed to ${email}.`);
  const opened = await testApp.app.request(link);
  const cookie = opened.headers
    .getSetCookie()
    .map((each) => each.split(';')[0])
    .join('; ');
  return createORPCClient(
    new RPCLink({
      url: 'http://localhost:4000/rpc',
      headers: { cookie },
      fetch: async (request) => await testApp.app.fetch(request),
    }),
  );
}

const exercise = (id: string, change: { retired: boolean }) => ({
  id,
  kind: 'drill' as const,
  difficulty: 'beginner' as const,
  skills: ['BOL' as const],
  text: { is: { name: id, steps: ['Áfram'], why: 'Af því' } },
  animation: null,
  ...change,
});

/** A tablet in Player Mode for Sara, whose Parent also has Jón, and a library with one Retired Exercise. */
async function tabletInPlayerMode() {
  const testApp = createTestApp();
  await testApp.fakes.library.builtInContent.replace({
    exercises: [exercise('tipp', { retired: false }), exercise('gamalt', { retired: true })],
    sessions: [],
  });
  const tablet = await signedIn(testApp, 'anna@example.com');
  const sara = await tablet.family.createPlayer({ name: 'Sara', number: 7, pin: '1234', consent: true });
  const jon = await tablet.family.createPlayer({ name: 'Jón', number: 9, pin: '5678', consent: true });
  await tablet.family.enterPlayerMode({ playerId: sara.id, pin: '1234' });
  return { testApp, tablet, sara, jon };
}

let runs = 0;
function runOf(playerId: string, exerciseId = 'tipp') {
  runs++;
  return {
    id: `0190c000-0000-7000-8000-${runs.toString().padStart(12, '0')}`,
    playerId,
    sessionId: 'fyrsta-aefing',
    intensity: 'medium' as const,
    exercises: [{ exerciseId, plannedSeconds: 45, doneSeconds: 45 }],
    startedAt: '2026-03-02T17:00:00.000Z',
    endedAt: '2026-03-02T17:01:00.000Z',
    timeZone: 'Atlantic/Reykjavik',
  };
}

describe('a recorded Session Run', () => {
  it('is awarded its Skill Points, which the scoring screen reads', async () => {
    const { tablet, sara } = await tabletInPlayerMode();
    const { runId } = await tablet.training.recordRun(runOf(sara.id));

    expect(await tablet.progress.runResult({ runId })).toMatchObject({
      status: 'awarded',
      points: [{ skill: 'BOL', points: 18 }],
    });
  });

  it('counts once when the device sends it twice', async () => {
    const { tablet, sara } = await tabletInPlayerMode();
    const run = runOf(sara.id);
    await tablet.training.recordRun(run);
    await tablet.training.recordRun(run);
    const { runId } = await tablet.training.recordRun(runOf(sara.id));

    const second = await tablet.progress.runResult({ runId });

    // 18 Skill Points before it, from the first run once: 36 would rate 2.
    expect(second.status === 'awarded' && second.before.skillRatings[0]).toEqual({ skill: 'BOL', rating: 1 });
  });

  it("names a Retired Exercise, and is a sibling's, sent from Sara's Player Mode", async () => {
    const { tablet, jon } = await tabletInPlayerMode();

    const run = runOf(jon.id, 'gamalt');

    expect(await tablet.training.recordRun(run)).toEqual({ runId: run.id });
  });

  it("refuses another family's Player", async () => {
    const { testApp } = await tabletInPlayerMode();
    const other = await signedIn(testApp, 'bjorn@example.com');
    const olafur = await other.family.createPlayer({ name: 'Ólafur', number: 4, pin: '4321', consent: true });
    const tablet = await signedIn(testApp, 'anna@example.com');

    await expect(tablet.training.recordRun(runOf(olafur.id))).rejects.toMatchObject({ code: 'NotYourPlayer' });
  });
});
