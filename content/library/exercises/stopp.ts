import type { Exercise } from '@thjalfurinn/library/content';

export const stopp: Exercise = {
  id: 'stopp',
  kind: 'drill',
  difficulty: 'intermediate',
  skills: ['REK', 'GAB'],
  text: {
    is: {
      name: 'Stopp & sprettur',
      steps: ['Rektu boltann rólega', 'Stoppa með ilinni', 'Bíða… gabba', 'Sprettur af stað!'],
      why: 'Breyttu um hraða. Yamal stoppar, bíður – og þýtur svo af stað áður en varnarmaðurinn bregst við.',
    },
  },
  animation: { key: 'exercises/stopp.18ed3412.riv', stateMachine: 'Exercise' },
  retired: false,
};
