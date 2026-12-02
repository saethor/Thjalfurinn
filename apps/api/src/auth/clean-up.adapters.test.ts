import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll, expect, it } from 'vitest';
import { deleteExpiredSignIns } from './clean-up.ts';
import { session, user, verification } from './schema.ts';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
afterAll(async () => await pool.end());
const db = drizzle({ client: pool });

// The cleanup runs at an instant long past, so it can only touch this test's rows: the adapter suite
// shares its database, and other files' sessions expire in the present.
const longAgo = new Date('2001-01-01T00:00:00Z');
const before = new Date('2000-12-31T00:00:00Z');
const after = new Date('2001-01-02T00:00:00Z');

// ADR 0017 and the privacy notice: expired sign-in sessions and magic-link tokens are deleted daily.
it('deletes expired sessions and sign-in links, and keeps the ones still valid', async () => {
  const run = crypto.randomUUID();
  await db.insert(user).values({ id: run, name: 'Parent', email: `parent-${run}@example.com` });
  await db.insert(session).values([
    { id: `expired-${run}`, token: `expired-${run}`, expiresAt: before, updatedAt: before, userId: run },
    { id: `valid-${run}`, token: `valid-${run}`, expiresAt: after, updatedAt: before, userId: run },
  ]);
  await db.insert(verification).values([
    { id: `expired-${run}`, identifier: run, value: 'hashed', expiresAt: before },
    { id: `valid-${run}`, identifier: run, value: 'hashed', expiresAt: after },
  ]);

  await deleteExpiredSignIns(db, longAgo);

  const sessions = await db.select({ id: session.id }).from(session).where(eq(session.userId, run));
  const links = await db.select({ id: verification.id }).from(verification).where(eq(verification.identifier, run));
  expect({ sessions, links }).toEqual({ sessions: [{ id: `valid-${run}` }], links: [{ id: `valid-${run}` }] });
});
