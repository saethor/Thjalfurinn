import { oc } from '@orpc/contract';
import { skills } from '@thjalfurinn/shared/contract';
import { z } from 'zod';

// Public to apps/web: the Library context's part of the oRPC contract. Each procedure's comment names
// its audience (ADR 0016); its handler runs that audience's middleware from shared.

/** Content in each language: Icelandic always, English once the Admin page adds it. */
const localized = <T extends z.ZodType>(text: T) => z.object({ is: text, en: text.optional() });

/** Byrjandi, Miðstig or Framhald, from easiest to hardest. */
const difficulty = z.enum(['beginner', 'intermediate', 'advanced']);

const exercise = z.object({
  id: z.string(),
  kind: z.enum(['drill', 'fitnessExercise']),
  difficulty,
  /** One to three, most trained first. */
  skills: z.array(z.enum(skills)),
  text: localized(z.object({ name: z.string(), steps: z.array(z.string()), why: z.string() })),
  /** The public `.riv` file and its state machine, or `null` for the placeholder figure. */
  animation: z.object({ url: z.url(), stateMachine: z.string() }).nullable(),
});

const SessionNotFound = { status: 404, message: 'There is no Session with that id.' };

export const libraryContract = {
  /**
   * Player. The built-in Session cards, each with its Difficulty (its hardest Exercise's), sorted
   * Byrjandi, Miðstig, Framhald and then in their display order. Each card carries its Exercises'
   * Skills, in order, for its row of Skill-hue minis. GET, so the device can cache it.
   */
  sessions: oc.route({ method: 'GET' }).output(
    z.array(
      z.object({
        id: z.string(),
        name: localized(z.string()),
        difficulty,
        exerciseIds: z.array(z.string()),
        /** One per Exercise in `exerciseIds`' order; an Exercise the library doesn't have has none. */
        exerciseSkills: z.array(z.array(z.enum(skills))),
      }),
    ),
  ),

  /**
   * Player. One Session with its Difficulty and its Exercises embedded, in order: everything a Session Run needs, in
   * one response the device can cache (GET).
   */
  session: oc
    .route({ method: 'GET' })
    .input(z.object({ sessionId: z.string() }))
    .output(z.object({ id: z.string(), name: localized(z.string()), difficulty, exercises: z.array(exercise) }))
    .errors({ SessionNotFound }),
};
