import { bigint, index, jsonb, pgSchema, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import type { RanExercise } from '../../domain/session-run.ts';

// The Training context's own Postgres schema (ADR 0003). Change it, then run
// `pnpm --filter @thjalfurinn/training db:generate` and commit the new migration.
// No foreign keys into another context's schema: a reference across contexts is an identity.
export const training = pgSchema('training');

// A Session Run's facts only (ADR 0006): no completed flags, no points. Written once, never changed.
export const sessionRuns = training.table(
  'session_runs',
  {
    // Made on the device.
    id: uuid('id').primaryKey(),
    // The recorded sequence: the order runs were recorded in, which awards follow (ADR 0007).
    sequence: bigint('sequence', { mode: 'number' }).generatedAlwaysAsIdentity().notNull().unique(),
    // The Parent it was recorded under, in the auth tables: an identity, no foreign key.
    parentId: text('parent_id').notNull(),
    // Identities in `family` and `library`: no foreign keys.
    playerId: uuid('player_id').notNull(),
    sessionId: text('session_id').notNull(),
    intensity: text('intensity', { enum: ['light', 'medium', 'hard'] }).notNull(),
    // In run order. Repeats are allowed, so this is a list rather than a join table.
    exercises: jsonb('exercises').$type<RanExercise[]>().notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    endedAt: timestamp('ended_at', { withTimezone: true }).notNull(),
    timeZone: text('time_zone').notNull(),
  },
  (table) => [
    index('session_runs_player_sequence').on(table.playerId, table.sequence),
    index('session_runs_player_started_at').on(table.playerId, table.startedAt),
  ],
);
