import { describe, expect, it } from 'vitest';
import type { LibraryAdapters } from '../application/library-adapters.ts';
import type { BuiltInSession } from '../domain/built-in-content.ts';
import type { Exercise } from '../domain/exercise.ts';

/**
 * The Library ports' behaviour, held by the fakes and by the real adapters alike. The real
 * database keeps rows between runs, so every id here is new to the run.
 */
export function describeLibraryAdapters(name: string, make: () => LibraryAdapters): void {
  describe(name, () => {
    const run = Math.random().toString(36).slice(2, 10);
    const id = (slug: string) => `${slug}-${run}`;

    const tipp: Exercise = {
      id: id('tipp'),
      kind: 'drill',
      difficulty: 'beginner',
      skills: ['SNE', 'BOL'],
      text: {
        is: { name: 'Tipp-tapp', steps: ['Boltinn er kyrr', 'Hratt til skiptis'], why: 'Hraðir fætur.' },
        en: { name: 'Toe taps', steps: ['The ball is still', 'Quickly, in turn'], why: 'Quick feet.' },
      },
      animation: null,
      retired: false,
    };
    const rulla: Exercise = {
      id: id('rulla'),
      kind: 'drill',
      difficulty: 'intermediate',
      skills: ['BOL'],
      text: { is: { name: 'Rúlla', steps: ['Ilin ofan á boltann'], why: 'Ilin stjórnar boltanum.' } },
      animation: { key: 'exercises/rulla.0a1b2c3d.riv', stateMachine: 'Exercise' },
      retired: true,
    };
    const session = (slug: string, exerciseIds: string[]): BuiltInSession => ({
      id: id(slug),
      name: { is: slug },
      exerciseIds,
    });
    const ours = (sessions: BuiltInSession[]) => sessions.filter((each) => each.id.endsWith(run));

    it('lists the stored Exercise ids', async () => {
      const adapters = make();
      await adapters.builtInContent.replace({ exercises: [tipp, rulla], sessions: [] });

      expect(await adapters.builtInContent.storedExerciseIds()).toEqual(expect.arrayContaining([tipp.id, rulla.id]));
    });

    it('reads back every stored field of an Exercise by id, and leaves out an unknown id', async () => {
      const adapters = make();
      await adapters.builtInContent.replace({ exercises: [tipp, rulla], sessions: [] });

      const read = await adapters.exercises.byIds([rulla.id, tipp.id, id('nothing')]);

      expect(read).toEqual(expect.arrayContaining([tipp, rulla]));
      expect(read).toHaveLength(2);
    });

    it('overwrites the Sessions, in the given order, and deletes the ones left out', async () => {
      const adapters = make();
      const first = session('first', [tipp.id]);
      const second = session('second', [tipp.id, rulla.id, tipp.id]);
      const third = session('third', [rulla.id]);
      await adapters.builtInContent.replace({ exercises: [tipp, rulla], sessions: [first, second, third] });

      const renamed = { ...first, name: { is: 'Fyrsta', en: 'First' } };
      await adapters.builtInContent.replace({ exercises: [tipp, rulla], sessions: [third, renamed] });

      expect(ours(await adapters.sessions.inOrder())).toEqual([third, renamed]);
    });

    it('reads one Session by id, and null for an unknown id', async () => {
      const adapters = make();
      const first = session('first', [tipp.id, rulla.id, tipp.id]);
      await adapters.builtInContent.replace({ exercises: [tipp, rulla], sessions: [first] });

      expect(await adapters.sessions.byId(first.id)).toEqual(first);
      expect(await adapters.sessions.byId(id('nothing'))).toBeNull();
    });
  });
}
