// `pnpm db:migrate`, and Railway's pre-deploy: applies every context's migrations before the new
// version takes traffic. Idempotent. Migrations are expand/contract, so the running version keeps
// working against the migrated database.
import { familyMigrations } from '@thjalfurinn/family/migrations';
import { libraryMigrations } from '@thjalfurinn/library/migrations';
import { progressMigrations } from '@thjalfurinn/progress/migrations';
import { sharedMigrations } from '@thjalfurinn/shared/migrations';
import { trainingMigrations } from '@thjalfurinn/training/migrations';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { authMigrations } from './auth/migrations.ts';
import { required } from './env.ts';

// One entry per migrations folder: auth's (Better Auth's tables) and each context's.
// Each folder gets its own table in the `drizzle` schema, because the migrator
// skips every migration older than the newest one recorded in its table.
const folders = [
  authMigrations,
  sharedMigrations,
  familyMigrations,
  libraryMigrations,
  trainingMigrations,
  progressMigrations,
];

const pool = new Pool({ connectionString: required('DATABASE_URL') });
try {
  const db = drizzle({ client: pool });
  for (const { name, folder } of folders) {
    await migrate(db, {
      migrationsFolder: folder,
      migrationsSchema: 'drizzle',
      migrationsTable: `__${name}_migrations`,
    });
    console.log(`migrated ${name}`);
  }
} finally {
  await pool.end();
}
