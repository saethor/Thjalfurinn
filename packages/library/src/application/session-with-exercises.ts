import type { SessionId } from '../domain/built-in-content.ts';
import { SessionNotFound } from '../domain/errors.ts';
import type { Exercise, Localized } from '../domain/exercise.ts';
import type { LibraryAdapters } from './library-adapters.ts';

/** An Exercise as a device plays it: its animation is a public `.riv` URL, or `null` for the placeholder. */
export type PlayableExercise = Omit<Exercise, 'animation' | 'retired'> & {
  animation: { url: string; stateMachine: string } | null;
};

/** A Session with its Exercises in order, a repeated one each time it comes. */
export type SessionWithExercises = { id: SessionId; name: Localized<string>; exercises: PlayableExercise[] };

/** Everything the start screen and a Session Run need about one built-in Session. */
export async function sessionWithExercises(
  adapters: LibraryAdapters,
  sessionId: SessionId,
): Promise<SessionWithExercises> {
  const session = await adapters.sessions.byId(sessionId);
  if (session === null) throw new SessionNotFound(sessionId);

  const byId = new Map((await adapters.exercises.byIds(session.exerciseIds)).map((each) => [each.id, each]));
  const exercises = session.exerciseIds.flatMap((id) => {
    const exercise = byId.get(id);
    return exercise ? [playable(adapters, exercise)] : [];
  });
  return { id: session.id, name: session.name, exercises };
}

function playable(adapters: LibraryAdapters, { animation, retired: _, ...exercise }: Exercise): PlayableExercise {
  return {
    ...exercise,
    animation:
      animation === null
        ? null
        : { url: adapters.animations.urlOf(animation.key), stateMachine: animation.stateMachine },
  };
}
