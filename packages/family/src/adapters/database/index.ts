import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { FamilyAdapters } from '../../application/family-adapters.ts';

/** Family's real adapters, on the connection main.ts opens. */
export function createFamilyAdapters(_infrastructure: { db: NodePgDatabase }): FamilyAdapters {
  return {};
}
