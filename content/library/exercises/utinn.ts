import type { Exercise } from '@thjalfurinn/library/content';

export const utinn: Exercise = {
  id: 'utinn',
  kind: 'drill',
  difficulty: 'advanced',
  skills: ['REK', 'GAB', 'BOL'],
  text: {
    is: {
      name: 'Út, inn og aftan fót',
      steps: [
        'Hægri utanfótar – út →',
        'Hægri innanfótar – inn ←',
        'Hægri fer aftur fyrir vinstri fót',
        'Ýttu boltanum fram ↑',
      ],
      why: 'Út, inn – og óvænt fram! Yamal blandar hreyfingum saman svo varnarmaðurinn veit aldrei hvert boltinn fer.',
    },
  },
  animation: null,
  retired: false,
};
