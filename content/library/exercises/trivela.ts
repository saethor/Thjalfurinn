import type { Exercise } from '@thjalfurinn/library/content';

export const trivela: Exercise = {
  id: 'trivela',
  kind: 'drill',
  difficulty: 'advanced',
  skills: ['SPY', 'VIN'],
  text: {
    is: {
      name: 'Trivela',
      steps: ['Vinstri – utanfótar', 'Sparkaðu í hlið boltans', 'Boltinn sveigir', 'Miðaðu á merki á veggnum'],
      why: 'Yamal sendir með utanverðum vinstri fæti. Boltinn sveigir og varnarmenn ná honum ekki.',
    },
  },
  animation: null,
  retired: false,
};
