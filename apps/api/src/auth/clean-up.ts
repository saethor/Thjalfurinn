import { lt } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { session, verification } from './schema.ts';

/**
 * Deletes the sign-in sessions and magic-link tokens (Better Auth's `verification` rows) that
 * expired before `now`. Better Auth already refuses them; this keeps them from being stored longer
 * than the privacy notice says (ADR 0017). Run daily by `clean-up-sign-ins.ts`.
 */
export async function deleteExpiredSignIns(
  db: NodePgDatabase,
  now: Date,
): Promise<{ sessions: number; signInLinks: number }> {
  const sessions = await db.delete(session).where(lt(session.expiresAt, now));
  const signInLinks = await db.delete(verification).where(lt(verification.expiresAt, now));
  return { sessions: sessions.rowCount ?? 0, signInLinks: signInLinks.rowCount ?? 0 };
}
