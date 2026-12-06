import type { Exercise } from '@thjalfurinn/library/content';

export const vinstri: Exercise = {
  id: 'vinstri',
  kind: 'drill',
  difficulty: 'intermediate',
  skills: ['VIN', 'REK'],
  text: {
    is: {
      name: 'Bara vinstri',
      steps: ['Bara vinstri fótur!', 'Utanfótar ← ←', 'Innanfótar → →', 'Litlar snertingar'],
      why: 'Vinstri fóturinn er galdrafóturinn hans Yamal. Hér snertirðu boltann bara með vinstri – utanfótar og innanfótar.',
    },
  },
  animation: { key: 'exercises/vinstri.6f3f6a20.riv', stateMachine: 'Exercise' },
  retired: false,
};
