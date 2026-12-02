import type { Skill } from '@thjalfurinn/shared';
import { bigint, boolean, date, index, integer, pgSchema, primaryKey, smallint, text, uuid } from 'drizzle-orm/pg-core';

// The Progress context's own Postgres schema (ADR 0003). Change it, then run
// `pnpm --filter @thjalfurinn/progress db:generate` and commit the new migration.
// No foreign keys into another context's schema: a reference across contexts is an identity.
export const progress = pgSchema('progress');

// How far each Player's runs have been awarded: the recorded sequence of their last awarded run
// (ADR 0016). Catch-up awards the runs `training` recorded after it.
export const players = progress.table('players', {
  // An identity in `family`: no foreign key.
  playerId: uuid('player_id').primaryKey(),
  lastAwardedSequence: bigint('last_awarded_sequence', { mode: 'number' }).notNull(),
});

// One row per awarded Session Run, even one that earned nothing, so its result is never pending.
// Never recomputed (ADR 0007). Ratings and the Tier are derived on read (ADR 0008).
export const runAwards = progress.table(
  'run_awards',
  {
    // Identities in `training`: no foreign keys.
    runId: uuid('run_id').primaryKey(),
    playerId: uuid('player_id').notNull(),
    sequence: bigint('sequence', { mode: 'number' }).notNull(),
    // The run's Day: the local date it started on, in its own time zone.
    day: date('day', { mode: 'string' }).notNull(),
    dailyCapReached: boolean('daily_cap_reached').notNull(),
  },
  (table) => [index('run_awards_player_sequence').on(table.playerId, table.sequence)],
);

// The award per run per Skill: the Skill Points it earned there, when more than 0.
export const skillAwards = progress.table(
  'skill_awards',
  {
    runId: uuid('run_id')
      .notNull()
      .references(() => runAwards.runId),
    skill: text('skill').$type<Skill>().notNull(),
    points: integer('points').notNull(),
    // The order the run's Exercises list the Skills in, which the scoring screen shows.
    position: smallint('position').notNull(),
  },
  (table) => [primaryKey({ columns: [table.runId, table.skill] })],
);
