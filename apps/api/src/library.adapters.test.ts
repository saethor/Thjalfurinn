import { createLibraryAdapters } from '@thjalfurinn/library';
import { describeAnimationFiles, describeLibraryAdapters } from '@thjalfurinn/library/testing';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll, describe } from 'vitest';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
afterAll(async () => await pool.end());

describeLibraryAdapters('Library on Postgres', () =>
  createLibraryAdapters({
    db: drizzle({ client: pool }),
    animationsBaseUrl: 'https://animations.example',
    animationFiles: 'unchecked',
  }),
);

// The animations bucket over R2's S3 API with its read token, only read here. Rúlla's first upload
// stays in it for tablets that cached it (ADR 0015). Only with the token in the environment (R2_*,
// see .env.example): local development and CI have none, and the fake holds the same suite.
const bucket = {
  accountId: process.env.R2_ACCOUNT_ID,
  accessKeyId: process.env.R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  bucket: process.env.R2_ANIMATIONS_BUCKET,
};
const hasToken = Object.values(bucket).every((value) => value !== undefined && value !== '' && value !== 'off');

describe.runIf(hasToken)('with the R2 read token', () => {
  describeAnimationFiles(
    'Animation files in R2',
    () =>
      createLibraryAdapters({
        db: drizzle({ client: pool }),
        animationsBaseUrl: 'https://animations.example',
        animationFiles: {
          accountId: bucket.accountId ?? '',
          accessKeyId: bucket.accessKeyId ?? '',
          secretAccessKey: bucket.secretAccessKey ?? '',
          bucket: bucket.bucket ?? '',
        },
      }).animationFiles,
    { storedKey: 'exercises/rulla.1.riv' },
  );
});
