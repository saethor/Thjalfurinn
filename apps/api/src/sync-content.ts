// `pnpm db:content`, and Railway's pre-deploy right after the migrations: writes the built-in
// Exercises and Sessions from `content/library/` into the library (ADR 0015). Local dev and the
// end-to-end setup run it too, so every database has the same library. It throws, and so fails the
// deploy and leaves the running version in place, when the content breaks a rule.
import { createLibraryAdapters } from '@thjalfurinn/library';
import { syncBuiltInContent } from '@thjalfurinn/library/content';
import { builtInContent } from '@thjalfurinn/library-content';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { animationFiles, required } from './env.ts';

const pool = new Pool({ connectionString: required('DATABASE_URL') });
const animationsBaseUrl = required('R2_PUBLIC_BASE_URL');
// Each animation key is checked in the bucket with its read token; `off` locally and in the flows.
const files = animationFiles();
try {
  const library = createLibraryAdapters({ db: drizzle({ client: pool }), animationsBaseUrl, animationFiles: files });
  await syncBuiltInContent(library, builtInContent);
  console.log(
    `synced ${builtInContent.exercises.length} Exercises and ${builtInContent.sessions.length} built-in Sessions`,
  );
} finally {
  await pool.end();
}
