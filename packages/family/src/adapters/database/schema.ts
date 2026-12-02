import { sql } from 'drizzle-orm';
import { integer, pgSchema, smallint, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

// The Family context's own Postgres schema (ADR 0003). Change it, then run
// `pnpm --filter @thjalfurinn/family db:generate` and commit the new migration.
// No foreign keys into another context's schema: a reference across contexts is an identity.
export const family = pgSchema('family');

export const players = family.table(
  'players',
  {
    // UUIDv7, so ordering by id is ordering by creation.
    id: uuid('id').primaryKey(),
    // The Parent's id in the auth tables: an identity, no foreign key.
    parentId: text('parent_id').notNull(),
    name: text('name').notNull(),
    number: smallint('number').notNull(),
    pinHash: text('pin_hash').notNull(),
    consentedAt: timestamp('consented_at', { withTimezone: true }).notNull(),
    wrongPins: integer('wrong_pins').notNull(),
    lockedUntil: timestamp('locked_until', { withTimezone: true }),
  },
  // The use case refuses a taken name first; this catches two Players created at once.
  (table) => [uniqueIndex('players_parent_name_unique').on(table.parentId, sql`lower(${table.name})`)],
);
