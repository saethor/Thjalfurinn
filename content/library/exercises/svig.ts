import type { Exercise } from '@thjalfurinn/library/content';

export const svig: Exercise = {
  id: 'svig',
  kind: 'drill',
  difficulty: 'intermediate',
  skills: ['REK', 'SNE'],
  text: {
    is: {
      name: 'Svig',
      steps: ['4 keilur í röð', 'Litlar snertingar', 'Á milli keilanna', 'Fram og til baka'],
      why: 'Rekja fram hjá mörgum. Yamal fer fram hjá mörgum varnarmönnum með litlum snertingum.',
    },
  },
  animation: { key: 'exercises/svig.d1b5b59f.riv', stateMachine: 'Exercise' },
  retired: false,
};
