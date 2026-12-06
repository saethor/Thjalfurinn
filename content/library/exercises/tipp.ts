import type { Exercise } from '@thjalfurinn/library/content';

export const tipp: Exercise = {
  id: 'tipp',
  kind: 'drill',
  difficulty: 'beginner',
  skills: ['SNE', 'BOL'],
  text: {
    is: {
      name: 'Tipp-tapp',
      steps: ['Boltinn er kyrr', 'Vinstri tá á boltann', 'Hægri tá á boltann', 'Hratt til skiptis'],
      why: 'Hraðir fætur. Yamal snertir boltann oft og hratt – þannig heldur hann honum alltaf nálægt sér.',
    },
  },
  animation: { key: 'exercises/tipp.e8b4d316.riv', stateMachine: 'Exercise' },
  retired: false,
};
