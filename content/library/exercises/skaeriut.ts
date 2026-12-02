import type { Exercise } from '@thjalfurinn/library/content';

export const skaeriut: Exercise = {
  id: 'skaeriut',
  kind: 'drill',
  difficulty: 'advanced',
  skills: ['GAB', 'REK', 'BOL'],
  text: {
    is: {
      name: 'Skæri út, skæri inn og kross',
      steps: [
        'Hægri skæri – út til hægri →',
        'Hægri skæri – aftur til vinstri ←',
        'Fæturnir krossast',
        'Vinstri ýtir boltanum fram ↑',
        'Hægri er enn í krossi',
      ],
      why: 'Tvö gabb og óvæntur endir. Skærin rugla varnarmanninn – og meðan fæturnir eru í krossi ýtir vinstri boltanum fram þar sem hann býst ekki við. Svona gabb hjálpar Yamal einn á móti einum.',
    },
  },
  animation: null,
  retired: false,
};
