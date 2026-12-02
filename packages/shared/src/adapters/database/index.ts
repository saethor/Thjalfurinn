import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { SharedAdapters } from '../../application/shared-adapters.ts';

/** Shared's real adapters, on the connection main.ts opens. */
export function createSharedAdapters(_infrastructure: { db: NodePgDatabase }): SharedAdapters {
  return {};
}
