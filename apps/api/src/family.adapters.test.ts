import { createFamilyAdapters } from '@thjalfurinn/family';
import { describeFamilyAdapters } from '@thjalfurinn/family/testing';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll } from 'vitest';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
afterAll(async () => await pool.end());

describeFamilyAdapters('Family on Postgres', () => createFamilyAdapters({ db: drizzle({ client: pool }) }));
