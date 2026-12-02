import { createLibraryAdapters } from '@thjalfurinn/library';
import { describeAnimationFiles, describeLibraryAdapters } from '@thjalfurinn/library/testing';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll } from 'vitest';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
afterAll(async () => await pool.end());

describeLibraryAdapters('Library on Postgres', () =>
  createLibraryAdapters({ db: drizzle({ client: pool }), animationsBaseUrl: 'https://animations.example' }),
);

// The production animations bucket, which is public and only read here. Rúlla's first upload stays
// in it for tablets that cached it (ADR 0015).
describeAnimationFiles(
  'Animation files in R2',
  () =>
    createLibraryAdapters({
      db: drizzle({ client: pool }),
      animationsBaseUrl: 'https://animations.thjalfurinn.saethor.is',
    }).animationFiles,
  { storedKey: 'exercises/rulla.1.riv' },
);
