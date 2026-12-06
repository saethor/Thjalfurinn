import type { Exercise } from '@thjalfurinn/library/content';

export const kroketta: Exercise = {
  id: 'kroketta',
  kind: 'drill',
  difficulty: 'intermediate',
  skills: ['SNE', 'REK'],
  text: {
    is: {
      name: 'Króketta',
      steps: ['Hægri innanfótar ←', 'Vinstri innanfótar →', 'Hratt!', 'Frá fæti til fótar'],
      why: 'Hraðar snertingar á litlu svæði. Yamal kemst í gegnum þröng svæði með því að færa boltann hratt frá fæti til fótar.',
    },
  },
  animation: { key: 'exercises/kroketta.70ec1605.riv', stateMachine: 'Exercise' },
  retired: false,
};
