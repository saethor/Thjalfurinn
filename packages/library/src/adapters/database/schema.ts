import type { Skill } from '@thjalfurinn/shared';
import { boolean, integer, jsonb, pgSchema, text } from 'drizzle-orm/pg-core';
import type { ExerciseText, Localized } from '../../domain/exercise.ts';

// The Library context's own Postgres schema (ADR 0003). Change it, then run
// `pnpm --filter @thjalfurinn/library db:generate` and commit the new migration.
// No foreign keys into another context's schema: a reference across contexts is an identity.
export const library = pgSchema('library');

// Written only by the content sync while the repo owns built-in content (ADR 0015). Rows are
// never deleted: an Exercise is Retired instead (ADR 0009).
export const exercises = library.table('exercises', {
  id: text('id').primaryKey(),
  kind: text('kind', { enum: ['drill', 'fitnessExercise'] }).notNull(),
  difficulty: text('difficulty', { enum: ['beginner', 'intermediate', 'advanced'] }).notNull(),
  skills: text('skills').array().$type<Skill[]>().notNull(),
  text: jsonb('text').$type<Localized<ExerciseText>>().notNull(),
  // Both set, or both null for the placeholder figure.
  animationKey: text('animation_key'),
  animationStateMachine: text('animation_state_machine'),
  retired: boolean('retired').notNull(),
});

export const builtInSessions = library.table('built_in_sessions', {
  id: text('id').primaryKey(),
  name: jsonb('name').$type<Localized<string>>().notNull(),
  // Exercise ids, in order. Repeats are allowed, so this is a list rather than a join table.
  exerciseIds: text('exercise_ids').array().notNull(),
  // The display order, from the files' order.
  position: integer('position').notNull(),
});
