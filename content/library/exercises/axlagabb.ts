import type { Exercise } from '@thjalfurinn/library/content';

export const axlagabb: Exercise = {
  id: 'axlagabb',
  kind: 'drill',
  difficulty: 'intermediate',
  skills: ['GAB'],
  text: {
    is: {
      name: 'Axlagabb',
      steps: ['Hallaðu þér til hægri', 'Ekki snerta boltann!', 'Hægri innanfótar ýtir til vinstri ←', 'Svo öfugt'],
      why: 'Gabba með líkamanum. Yamal lætur varnarmanninn halda að hann fari í eina átt – og fer svo í hina.',
    },
  },
  animation: { key: 'exercises/axlagabb.d6cb291c.riv', stateMachine: 'Exercise' },
  retired: false,
};
