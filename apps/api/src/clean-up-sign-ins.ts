// `pnpm db:clean-up`, and the daily `auth-cleanup` cron on Railway (.railway/railway.ts): deletes
// expired sign-in sessions and magic-link tokens, so they're gone within a day of expiring, as the
// privacy notice promises (ADR 0017). Idempotent; a failed run is caught up by the next one.
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { deleteExpiredSignIns } from './auth/clean-up.ts';
import { required } from './env.ts';

const pool = new Pool({ connectionString: required('DATABASE_URL') });
try {
  const deleted = await deleteExpiredSignIns(drizzle({ client: pool }), new Date());
  console.log(`deleted ${deleted.sessions} expired sessions and ${deleted.signInLinks} expired sign-in links`);
} finally {
  await pool.end();
}
