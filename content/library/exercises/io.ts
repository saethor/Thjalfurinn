import type { Exercise } from '@thjalfurinn/library/content';

export const io: Exercise = {
  id: 'io',
  kind: 'drill',
  difficulty: 'beginner',
  skills: ['REK', 'SNE'],
  text: {
    is: {
      name: 'Innan – utan',
      steps: ['Innanfótar ←', 'Utanfótar →', 'Sami fótur', 'Svo hinn fóturinn'],
      why: 'Boltinn límdur við fótinn. Þannig rekur Yamal boltann í gegnum þröng svæði.',
    },
  },
  animation: { key: 'exercises/io.a2fe529f.riv', stateMachine: 'Exercise' },
  retired: false,
};
