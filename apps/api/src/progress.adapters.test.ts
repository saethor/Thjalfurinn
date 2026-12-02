import { createProgressAdapters } from '@thjalfurinn/progress';
import { describeProgressAdapters } from '@thjalfurinn/progress/testing';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll } from 'vitest';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
afterAll(async () => await pool.end());

describeProgressAdapters('Progress on Postgres', () => createProgressAdapters({ db: drizzle({ client: pool }) }));
