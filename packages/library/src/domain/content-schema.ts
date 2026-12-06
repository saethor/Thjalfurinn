import { skills } from '@thjalfurinn/shared';
import { z } from 'zod';

// The shape of `content/library/`, beyond what its TypeScript types say. The rules between
// Exercises and Sessions are checked in `checkSessions`, with errors of their own.

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'an ASCII slug such as `tipp` or `fyrsta-aefing`');
const text = z.string().trim().min(1);

const localized = <T extends z.ZodType>(value: T) => z.strictObject({ is: value, en: value.optional() });

const exerciseText = z.strictObject({ name: text, steps: z.array(text).min(1), why: text });

const exercise = z.strictObject({
  id: slug,
  kind: z.enum(['drill', 'fitnessExercise']),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  skills: z
    .array(z.enum(skills))
    .min(1)
    .max(3)
    .refine((list) => new Set(list).size === list.length, 'a Skill is listed once'),
  text: localized(exerciseText),
  // `exercises/<id>.<hash>.riv`, the hash of its assembled source (ADR 0022). Rúlla keeps its
  // hand-bumped `.<n>.riv` (ADR 0013) until it is built from the Rig.
  animation: z
    .strictObject({ key: z.string().regex(/^exercises\/[a-z0-9-]+\.(\d+|[0-9a-f]{8})\.riv$/), stateMachine: text })
    .nullable(),
  retired: z.boolean(),
});

const session = z.strictObject({
  id: slug,
  name: localized(text),
  // The size rule is checkSessions', so it fails with its own error.
  exerciseIds: z.array(z.string()),
});

const uniqueIds = (items: { id: string }[]) => new Set(items.map((item) => item.id)).size === items.length;

export const builtInContentSchema = z.strictObject({
  exercises: z.array(exercise).refine(uniqueIds, 'every Exercise has its own id'),
  sessions: z.array(session).refine(uniqueIds, 'every Session has its own id'),
});
