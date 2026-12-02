import { createTrainingAdapters } from '@thjalfurinn/training';
import { describeTrainingAdapters } from '@thjalfurinn/training/testing';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll } from 'vitest';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
afterAll(async () => await pool.end());

describeTrainingAdapters('Training on Postgres', () => createTrainingAdapters({ db: drizzle({ client: pool }) }));
