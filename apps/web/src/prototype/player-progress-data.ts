// PROTOTYPE (#65), throwaway. Stub data for how locks and the week look to the Player. Nothing here
// talks to the API: the knobs in the state panel stand in for the Player's read and the run result.
import type { Skill } from '@thjalfurinn/shared/contract';

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';
export const difficulties: Difficulty[] = ['beginner', 'intermediate', 'advanced'];
export const difficultyName: Record<Difficulty, string> = {
  beginner: 'Byrjandi',
  intermediate: 'Miðstig',
  advanced: 'Framhald',
};
/** Trained Days that open each Difficulty ("What earns Intermediate and Advanced"). */
export const threshold: Record<Difficulty, number> = { beginner: 0, intermediate: 3, advanced: 10 };

export type Exercise = { id: string; no: number; name: string; skills: Skill[]; difficulty: Difficulty };

const ex = (id: string, no: number, name: string, skills: Skill[], difficulty: Difficulty): Exercise => ({
  id,
  no,
  name,
  skills,
  difficulty,
});

export const exercises: Record<string, Exercise> = Object.fromEntries(
  [
    ex('tipp', 1, 'Tipp-tapp', ['SNE', 'BOL'], 'beginner'),
    ex('rulla', 2, 'Rúlla', ['BOL'], 'beginner'),
    ex('veggur', 3, 'Veggurinn', ['SPY', 'BOL'], 'beginner'),
    ex('vmove', 4, 'V-hreyfing', ['REK', 'BOL'], 'intermediate'),
    ex('stopp', 5, 'Stopp & sprettur', ['REK', 'GAB'], 'intermediate'),
    ex('axlagabb', 6, 'Axlagabb', ['GAB'], 'intermediate'),
    ex('kroketta', 7, 'Króketta', ['SNE', 'REK'], 'intermediate'),
    ex('snuningur', 8, 'Snúningsskot', ['SPY', 'VIN'], 'intermediate'),
    ex('vinstri', 9, 'Bara vinstri', ['VIN', 'REK'], 'intermediate'),
    ex('krokur', 10, 'Krókur', ['REK', 'GAB'], 'intermediate'),
    ex('skaeri', 11, 'Skæri', ['GAB', 'REK'], 'advanced'),
    ex('cruyff', 12, 'Cruyff-snúningur', ['GAB', 'BOL'], 'advanced'),
    ex('teygja', 13, 'Teygja', ['GAB', 'SNE'], 'advanced'),
    ex('tvoskaeri', 14, 'Tvöföld skæri', ['GAB', 'SNE'], 'advanced'),
    ex('klippa', 15, 'Klippa inn', ['GAB', 'VIN', 'SPY'], 'advanced'),
  ].map((e) => [e.id, e]),
);

export type Session = { id: string; name: string; exerciseIds: string[] };

// Invented groupings: today's three built-in Sessions all hold a Miðstig or Framhald Exercise, so a
// new Player would have nothing open. That's the "regrouping" fog on the map.
export const sessions: Session[] = [
  { id: 'fyrsta', name: 'Fyrsta æfing', exerciseIds: ['tipp', 'rulla', 'veggur', 'tipp', 'rulla', 'veggur'] },
  { id: 'boltinn', name: 'Boltinn og ég', exerciseIds: ['rulla', 'tipp', 'veggur', 'rulla'] },
  { id: 'yamal', name: 'Yamal-tækni', exerciseIds: ['vmove', 'stopp', 'axlagabb', 'kroketta', 'snuningur', 'tipp'] },
  { id: 'vinstri', name: 'Vinstri fótur', exerciseIds: ['vinstri', 'snuningur', 'krokur', 'rulla', 'vmove'] },
  { id: 'framhald', name: 'Framhald', exerciseIds: ['skaeri', 'cruyff', 'teygja', 'tvoskaeri', 'stopp', 'krokur'] },
  { id: 'skaeri', name: 'Skærameistari', exerciseIds: ['skaeri', 'tvoskaeri', 'klippa', 'cruyff'] },
];

/** A Session's Difficulty, assumed to be its hardest Exercise's (still fog on the map). */
export function sessionDifficulty(session: Session): Difficulty {
  let hardest: Difficulty = 'beginner';
  for (const id of session.exerciseIds) {
    const d = exercises[id]?.difficulty ?? 'beginner';
    if (difficulties.indexOf(d) > difficulties.indexOf(hardest)) hardest = d;
  }
  return hardest;
}

export type ProtoState = {
  screen: 'home' | 'start' | 'scoring';
  sessionId: string;
  /** Trained Days so far, the Player's read. */
  trainedDays: number;
  weekDays: number;
  goal: number;
  weeksMet: number;
  /** Scoring only: the run result. */
  runOpened: Difficulty | null;
  runMetWeek: boolean;
  offline: boolean;
  /** Home only: a Difficulty that opened since the Player last looked (after a sync). */
  justOpened: Difficulty | null;
};

export const scenarios: { name: string; state: Partial<ProtoState> }[] = [
  {
    name: 'Nýr leikmaður',
    state: { trainedDays: 0, weekDays: 0, goal: 3, weeksMet: 0, justOpened: null, runOpened: null, runMetWeek: false },
  },
  {
    name: 'Einum degi frá Miðstigi',
    state: { trainedDays: 2, weekDays: 2, goal: 3, weeksMet: 1, justOpened: null, runOpened: null, runMetWeek: false },
  },
  {
    name: 'Run opnar Miðstig og nær vikunni',
    state: {
      screen: 'scoring',
      trainedDays: 3,
      weekDays: 3,
      goal: 3,
      weeksMet: 2,
      runOpened: 'intermediate',
      runMetWeek: true,
      offline: false,
    },
  },
  {
    name: 'Miðstig nýopnað (heima)',
    state: { screen: 'home', trainedDays: 3, weekDays: 3, goal: 3, weeksMet: 2, justOpened: 'intermediate' },
  },
  {
    name: 'Fram úr markmiði',
    state: { trainedDays: 7, weekDays: 5, goal: 3, weeksMet: 4, justOpened: null, runOpened: null, runMetWeek: false },
  },
  {
    name: 'Allt opið',
    state: { trainedDays: 14, weekDays: 1, goal: 4, weeksMet: 9, justOpened: null, runOpened: null, runMetWeek: false },
  },
];

export const initialState: ProtoState = {
  screen: 'home',
  sessionId: 'yamal',
  trainedDays: 2,
  weekDays: 2,
  goal: 3,
  weeksMet: 1,
  runOpened: null,
  runMetWeek: false,
  offline: false,
  justOpened: null,
};

export function isOpen(state: ProtoState, d: Difficulty) {
  return state.trainedDays >= threshold[d];
}

/** The next Difficulty still locked, and the Days it needs; null when all are open. */
export function nextUnlock(state: ProtoState): { difficulty: Difficulty; need: number; daysLeft: number } | null {
  const next = difficulties.find((d) => !isOpen(state, d));
  if (next === undefined) return null;
  return { difficulty: next, need: threshold[next], daysLeft: threshold[next] - state.trainedDays };
}

/** Progress inside the next Difficulty's span, so Framhald counts 7 Days after Miðstig, not 10. */
export function unlockSpan(state: ProtoState) {
  const next = nextUnlock(state);
  if (next === null) return null;
  const from = threshold[difficulties[difficulties.indexOf(next.difficulty) - 1] ?? 'beginner'];
  return { ...next, size: next.need - from, done: state.trainedDays - from };
}

export const dayLetters = ['M', 'Þ', 'M', 'F', 'F', 'L', 'S'];
export const dayNames = ['Mánudagur', 'Þriðjudagur', 'Miðvikudagur', 'Fimmtudagur', 'Föstudagur', 'Laugardagur', 'Sunnudagur'];

/** Which weekdays were trained, with today being Thursday or later, and today trained when any are. */
export function weekShape(weekDays: number) {
  const today = Math.max(3, weekDays - 1);
  const trained = new Set<number>();
  if (weekDays > 0) trained.add(today);
  for (let d = 0; trained.size < weekDays && d < today; d += 2) trained.add(d);
  for (let d = 1; trained.size < weekDays && d < today; d += 2) trained.add(d);
  return { today, trained };
}

export const daysWord = (n: number) => (n % 10 === 1 && n % 100 !== 11 ? `${n} dagur` : `${n} dagar`);
/** Accusative, after "eftir", "Æfðu" and "í". */
export const daysAcc = (n: number) => (n % 10 === 1 && n % 100 !== 11 ? `${n} dag` : `${n} daga`);
export const weeksAcc = (n: number) => (n % 10 === 1 && n % 100 !== 11 ? `${n} viku` : `${n} vikur`);
export const weeksWord = (n: number) => (n % 10 === 1 && n % 100 !== 11 ? `${n} vika` : `${n} vikur`);
