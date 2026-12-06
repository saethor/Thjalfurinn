import type { Exercise } from '@thjalfurinn/library/content';

export const rullayta: Exercise = {
  id: 'rullayta',
  kind: 'drill',
  difficulty: 'beginner',
  skills: ['BOL', 'REK'],
  text: {
    is: {
      name: 'Rúlla og ýta',
      steps: ['Hægri il rúllar boltanum ←', 'Vinstri innanfótar ýtir →', 'Aftur og aftur', 'Svo öfugt'],
      why: 'Færa boltann frá varnarmanni. Ilin dregur boltann til hliðar og hinn fóturinn ýtir honum í nýja átt – eins og Yamal þegar hann leitar að plássi.',
    },
  },
  animation: { key: 'exercises/rullayta.96ebea68.riv', stateMachine: 'Exercise' },
  retired: false,
};
