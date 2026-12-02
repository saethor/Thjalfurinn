import { oc } from '@orpc/contract';
import { skills } from '@thjalfurinn/shared/contract';
import { z } from 'zod';

// Public to apps/web: the Library context's part of the oRPC contract. Each procedure's comment names
// its audience (ADR 0016); its handler runs that audience's middleware from shared.

/** Content in each language: Icelandic always, English once the Admin page adds it. */
const localized = <T extends z.ZodType>(text: T) => z.object({ is: text, en: text.optional() });

const exercise = z.object({
  id: z.string(),
  kind: z.enum(['drill', 'fitnessExercise']),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  /** One to three, most trained first. */
  skills: z.array(z.enum(skills)),
  text: localized(z.object({ name: z.string(), steps: z.array(z.string()), why: z.string() })),
  /** The public `.riv` file and its state machine, or `null` for the placeholder figure. */
  animation: z.object({ url: z.url(), stateMachine: z.string() }).nullable(),
});

const SessionNotFound = { status: 404, message: 'There is no Session with that id.' };

export const libraryContract = {
  /** Player. The built-in Session cards, in their display order. GET, so the device can cache it. */
  sessions: oc
    .route({ method: 'GET' })
    .output(z.array(z.object({ id: z.string(), name: localized(z.string()), exerciseIds: z.array(z.string()) }))),

  /**
   * Player. One Session with its Exercises embedded, in order: everything a Session Run needs, in
   * one response the device can cache (GET).
   */
  session: oc
    .route({ method: 'GET' })
    .input(z.object({ sessionId: z.string() }))
    .output(z.object({ id: z.string(), name: localized(z.string()), exercises: z.array(exercise) }))
    .errors({ SessionNotFound }),
};
