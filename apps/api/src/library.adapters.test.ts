import { createLibraryAdapters } from '@thjalfurinn/library';
import { describeLibraryAdapters } from '@thjalfurinn/library/testing';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll } from 'vitest';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
afterAll(async () => await pool.end());

describeLibraryAdapters('Library on Postgres', () =>
  createLibraryAdapters({ db: drizzle({ client: pool }), animationsBaseUrl: 'https://animations.example' }),
);
