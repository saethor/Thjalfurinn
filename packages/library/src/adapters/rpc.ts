import { implement } from '@orpc/server';
import { playerAudience, type SharedContext } from '@thjalfurinn/shared';
import type { LibraryAdapters } from '../application/library-adapters.ts';
import { sessionCards } from '../application/session-cards.ts';
import { sessionWithExercises } from '../application/session-with-exercises.ts';
import { libraryContract } from '../contract.ts';
import { SessionNotFound } from '../domain/errors.ts';

const os = implement(libraryContract).$context<SharedContext>();

// The Library context's part of the API contract. A handler catches the domain errors it knows and
// rethrows them as the procedure's typed errors (`errors.X({ data })`); anything else is a 500.
export function createLibraryRouter(adapters: LibraryAdapters) {
  return os.router({
    sessions: os.sessions.use(playerAudience).handler(async () => await sessionCards(adapters)),

    session: os.session.use(playerAudience).handler(async ({ input, errors }) => {
      try {
        return await sessionWithExercises(adapters, input.sessionId);
      } catch (error) {
        if (error instanceof SessionNotFound) throw errors.SessionNotFound();
        throw error;
      }
    }),
  });
}
