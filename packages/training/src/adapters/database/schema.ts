import { pgSchema } from 'drizzle-orm/pg-core';

// The Training context's own Postgres schema (ADR 0003). Change it, then run
// `pnpm --filter @thjalfurinn/training db:generate` and commit the new migration.
// No foreign keys into another context's schema: a reference across contexts is an identity.
export const training = pgSchema('training');
