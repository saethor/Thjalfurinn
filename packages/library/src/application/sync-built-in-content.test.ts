import { describe, expect, it } from 'vitest';
import type { BuiltInContent, BuiltInSession } from '../domain/built-in-content.ts';
import {
  AnimationMissing,
  BuiltInContentMalformed,
  ExerciseRemovedFromContent,
  NoBeginnerSession,
  SessionRepeatsExerciseBackToBack,
  SessionSizeOutOfRange,
  SessionUsesRetiredExercise,
  SessionUsesUnknownExercise,
} from '../domain/errors.ts';
import type { Exercise } from '../domain/exercise.ts';
import { createLibraryFakes } from '../testing/index.ts';
import { exercisesByIds } from './exercises-by-ids.ts';
import { syncBuiltInContent } from './sync-built-in-content.ts';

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

function session(id: string, exerciseIds: string[]): BuiltInSession {
  return { id, name: { is: id }, exerciseIds };
}

const tipp = exercise('tipp');
const rulla = exercise('rulla');
/** A Byrjandi Session on Rúlla: content always needs one (ADR 0015). */
const byrjun = session('byrjun', ['rulla']);

describe('syncBuiltInContent', () => {
  it('refuses content that leaves out an Exercise the library has', async () => {
    const adapters = createLibraryFakes();
    await syncBuiltInContent(adapters, { exercises: [tipp, rulla], sessions: [byrjun] });

    const withoutRulla: BuiltInContent = { exercises: [tipp], sessions: [] };

    await expect(syncBuiltInContent(adapters, withoutRulla)).rejects.toThrow(ExerciseRemovedFromContent);
  });

  it('refuses an Exercise with more than three Skills', async () => {
    const content: BuiltInContent = {
      exercises: [exercise('tipp', { skills: ['BOL', 'REK', 'GAB', 'SNE'] })],
      sessions: [],
    };

    await expect(syncBuiltInContent(createLibraryFakes(), content)).rejects.toThrow(BuiltInContentMalformed);
  });

  it('refuses two Exercises with the same id', async () => {
    const content: BuiltInContent = { exercises: [tipp, exercise('tipp')], sessions: [] };

    await expect(syncBuiltInContent(createLibraryFakes(), content)).rejects.toThrow(BuiltInContentMalformed);
  });

  it('refuses a Session that uses a Retired Exercise', async () => {
    const content: BuiltInContent = {
      exercises: [tipp, exercise('lofti', { retired: true })],
      sessions: [session('fyrsta-aefing', ['tipp', 'lofti'])],
    };

    await expect(syncBuiltInContent(createLibraryFakes(), content)).rejects.toThrow(SessionUsesRetiredExercise);
  });

  it('refuses a Session that uses an Exercise the files don’t have', async () => {
    const content: BuiltInContent = {
      exercises: [tipp],
      sessions: [session('fyrsta-aefing', ['tipp', 'tip'])],
    };

    await expect(syncBuiltInContent(createLibraryFakes(), content)).rejects.toThrow(SessionUsesUnknownExercise);
  });

  it('refuses a Session with no Exercises', async () => {
    const content: BuiltInContent = { exercises: [tipp], sessions: [session('tom', [])] };

    await expect(syncBuiltInContent(createLibraryFakes(), content)).rejects.toThrow(SessionSizeOutOfRange);
  });

  it('refuses a Session with more than 12 Exercises', async () => {
    const thirteen = Array.from({ length: 13 }, (_, index) => (index % 2 === 0 ? 'tipp' : 'rulla'));
    const content: BuiltInContent = { exercises: [tipp, rulla], sessions: [session('of-long', thirteen)] };

    await expect(syncBuiltInContent(createLibraryFakes(), content)).rejects.toThrow(SessionSizeOutOfRange);
  });

  it('refuses a Session with the same Exercise twice in a row', async () => {
    const content: BuiltInContent = {
      exercises: [tipp, rulla],
      sessions: [session('fyrsta-aefing', ['tipp', 'rulla', 'rulla'])],
    };

    await expect(syncBuiltInContent(createLibraryFakes(), content)).rejects.toThrow(SessionRepeatsExerciseBackToBack);
  });

  it('refuses content where no Session works out to Byrjandi, leaving a new Player nothing to open', async () => {
    const content: BuiltInContent = {
      exercises: [tipp, exercise('klippa', { difficulty: 'intermediate' })],
      sessions: [session('fyrsta-aefing', ['tipp', 'klippa'])],
    };

    await expect(syncBuiltInContent(createLibraryFakes(), content)).rejects.toThrow(NoBeginnerSession);
  });

  it('refuses an Exercise whose animation isn’t in storage', async () => {
    const adapters = createLibraryFakes({ animationKeys: ['exercises/rulla.0a1b2c3d.riv'] });
    const animated = exercise('rulla', {
      animation: { key: 'exercises/rulla.4e5f6a7b.riv', stateMachine: 'Exercise' },
    });

    await expect(syncBuiltInContent(adapters, { exercises: [tipp, animated], sessions: [] })).rejects.toThrow(
      AnimationMissing,
    );
  });

  it('accepts an Exercise whose animation is in storage', async () => {
    const adapters = createLibraryFakes({ animationKeys: ['exercises/rulla.0a1b2c3d.riv'] });
    const animated = exercise('rulla', {
      animation: { key: 'exercises/rulla.0a1b2c3d.riv', stateMachine: 'Exercise' },
    });

    await syncBuiltInContent(adapters, { exercises: [tipp, animated], sessions: [session('byrjun', ['tipp'])] });

    expect(await adapters.exercises.byIds(['rulla'])).toEqual([animated]);
  });

  it('accepts a Session that comes back to an Exercise later', async () => {
    const adapters = createLibraryFakes();
    const content: BuiltInContent = {
      exercises: [tipp, rulla],
      sessions: [session('fyrsta-aefing', ['tipp', 'rulla', 'tipp'])],
    };

    await syncBuiltInContent(adapters, content);

    expect(await adapters.sessions.inOrder()).toEqual(content.sessions);
  });

  it('deletes a Session whose file was removed, and keeps the rest in the files’ order', async () => {
    const adapters = createLibraryFakes();
    const first = session('fyrsta-aefing', ['tipp']);
    const second = session('yamal-taekni', ['rulla']);
    const third = session('framhald', ['tipp', 'rulla']);
    await syncBuiltInContent(adapters, { exercises: [tipp, rulla], sessions: [first, second, third] });

    await syncBuiltInContent(adapters, { exercises: [tipp, rulla], sessions: [third, first] });

    expect(await adapters.sessions.inOrder()).toEqual([third, first]);
  });

  it('writes an edited Exercise over the one in the library', async () => {
    const adapters = createLibraryFakes();
    await syncBuiltInContent(adapters, { exercises: [tipp, rulla], sessions: [byrjun] });

    await syncBuiltInContent(adapters, {
      exercises: [{ ...tipp, difficulty: 'advanced' }, rulla],
      sessions: [byrjun],
    });

    expect(await exercisesByIds(adapters, ['tipp'])).toEqual([
      { id: 'tipp', difficulty: 'advanced', skills: ['BOL'], retired: false },
    ]);
  });

  it('leaves the library as it was when it refuses the content', async () => {
    const adapters = createLibraryFakes();
    const before = session('fyrsta-aefing', ['tipp']);
    await syncBuiltInContent(adapters, { exercises: [tipp], sessions: [before] });

    const broken = session('fyrsta-aefing', ['tipp', 'tipp']);
    await syncBuiltInContent(adapters, { exercises: [tipp], sessions: [broken] }).catch(() => undefined);

    expect(await adapters.sessions.inOrder()).toEqual([before]);
  });
});

describe('exercisesByIds', () => {
  it('includes Retired Exercises and leaves out ids that never existed', async () => {
    const adapters = createLibraryFakes();
    const lofti = exercise('lofti', { difficulty: 'intermediate', skills: ['BOL', 'SNE'], retired: true });
    await syncBuiltInContent(adapters, { exercises: [tipp, lofti], sessions: [session('byrjun', ['tipp'])] });

    expect(await exercisesByIds(adapters, ['lofti', 'tip'])).toEqual([
      { id: 'lofti', difficulty: 'intermediate', skills: ['BOL', 'SNE'], retired: true },
    ]);
  });
});
