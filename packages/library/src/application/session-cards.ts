import type { Skill } from '@thjalfurinn/shared';
import { type BuiltInSession, sessionDifficulty } from '../domain/built-in-content.ts';
import { DIFFICULTIES, type Difficulty } from '../domain/exercise.ts';
import type { LibraryAdapters } from './library-adapters.ts';

/**
 * A Session card: the Session, its Difficulty (its hardest Exercise's), and each of its Exercises'
 * Skills in order, which the card draws as a row of Skill-hue minis.
 */
export type SessionCard = BuiltInSession & { difficulty: Difficulty; exerciseSkills: Skill[][] };

/**
 * The built-in Session cards, Byrjandi first, then Miðstig, then Framhald, and in the files' order
 * within each, so a new Player's Sessions come first.
 */
export async function sessionCards(adapters: LibraryAdapters): Promise<SessionCard[]> {
  const sessions = await adapters.sessions.inOrder();
  const exercises = await adapters.exercises.byIds(sessions.flatMap((session) => session.exerciseIds));
  const skillsOf = new Map(exercises.map((exercise) => [exercise.id, exercise.skills]));
  const cards = sessions.map((session) => ({
    ...session,
    difficulty: sessionDifficulty(session, exercises),
    exerciseSkills: session.exerciseIds.map((id) => skillsOf.get(id) ?? []),
  }));
  // A stable sort keeps the files' order within a Difficulty.
  return cards.sort((a, b) => DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty));
}
