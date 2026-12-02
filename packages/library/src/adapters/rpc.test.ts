// The Library context's part of the contract, through the contract client, on the fakes.
import { createRouterClient } from '@orpc/server';
import { describe, expect, it } from 'vitest';
import { syncBuiltInContent } from '../application/sync-built-in-content.ts';
import type { BuiltInContent } from '../domain/built-in-content.ts';
import type { Exercise } from '../domain/exercise.ts';
import { createLibraryFakes } from '../testing/index.ts';
import { createLibraryRouter } from './rpc.ts';

function exercise(id: string, changes: Partial<Exercise> = {}): Exercise {
  return {
    id,
    kind: 'drill',
    difficulty: 'beginner',
    skills: ['BOL'],
    text: { is: { name: id, steps: ['Boltinn er kyrr'], why: 'Yamal gerir þetta.' } },
    animation: null,
    retired: false,
    ...changes,
  };
}

const tipp = exercise('tipp', { skills: ['SNE', 'BOL'] });
const rulla = exercise('rulla', {
  difficulty: 'intermediate',
  animation: { key: 'exercises/rulla.1.riv', stateMachine: 'Exercise' },
});

const content: BuiltInContent = {
  exercises: [tipp, rulla],
  sessions: [
    { id: 'fyrsta-aefing', name: { is: 'Fyrsta æfing' }, exerciseIds: ['tipp', 'rulla', 'tipp'] },
    { id: 'framhald', name: { is: 'Framhald', en: 'Next steps' }, exerciseIds: ['rulla'] },
  ],
};

/** The library holding `content`, and its contract as a device in Player Mode, or in the Parent's mode, calls it. */
async function library() {
  const fakes = createLibraryFakes({ animationKeys: ['exercises/rulla.1.riv'] });
  await syncBuiltInContent(fakes, content);
  const router = createLibraryRouter(fakes);
  const signedIn = { parent: 'parent-anna', device: 'device-tablet', isAdmin: false };
  return {
    fakes,
    player: createRouterClient(router, { context: { signedIn: { ...signedIn, activePlayer: 'player-sara' } } }),
    parent: createRouterClient(router, { context: { signedIn: { ...signedIn, activePlayer: null } } }),
  };
}

describe('the Session cards', () => {
  it('lists the built-in Sessions in their display order, with their Exercise ids', async () => {
    const { player } = await library();

    expect(await player.sessions()).toEqual([
      { id: 'fyrsta-aefing', name: { is: 'Fyrsta æfing' }, exerciseIds: ['tipp', 'rulla', 'tipp'] },
      { id: 'framhald', name: { is: 'Framhald', en: 'Next steps' }, exerciseIds: ['rulla'] },
    ]);
  });
});

describe('one Session, for the start screen and the Session Run', () => {
  it("embeds its Exercises in the Session's order, a repeated one each time", async () => {
    const { player } = await library();

    const session = await player.session({ sessionId: 'fyrsta-aefing' });

    expect(session.name).toEqual({ is: 'Fyrsta æfing' });
    expect(session.exercises.map((each) => each.id)).toEqual(['tipp', 'rulla', 'tipp']);
  });

  it('gives each Exercise what the run shows: its text, Difficulty, Skills and kind', async () => {
    const { player } = await library();

    const [first] = (await player.session({ sessionId: 'fyrsta-aefing' })).exercises;

    expect(first).toEqual({
      id: 'tipp',
      kind: 'drill',
      difficulty: 'beginner',
      skills: ['SNE', 'BOL'],
      text: { is: { name: 'tipp', steps: ['Boltinn er kyrr'], why: 'Yamal gerir þetta.' } },
      animation: null,
    });
  });

  it('points an animated Exercise at its public .riv file and state machine', async () => {
    const { player } = await library();

    const [rulla] = (await player.session({ sessionId: 'framhald' })).exercises;

    expect(rulla?.animation).toEqual({
      url: 'https://animations.example/exercises/rulla.1.riv',
      stateMachine: 'Exercise',
    });
  });

  it("is SessionNotFound for a Session the library doesn't have", async () => {
    const { player } = await library();

    await expect(player.session({ sessionId: 'horfin' })).rejects.toMatchObject({ code: 'SessionNotFound' });
  });
});

describe('who may read the Sessions', () => {
  it("refuses the Parent's own mode: the Sessions are for a Player in Player Mode", async () => {
    const { parent } = await library();

    await expect(parent.sessions()).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(parent.session({ sessionId: 'fyrsta-aefing' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
