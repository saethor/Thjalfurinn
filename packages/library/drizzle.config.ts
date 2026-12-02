import { defineConfig } from 'drizzle-kit';

// Generates Library's migrations from its schema: `pnpm --filter @thjalfurinn/library db:generate`.
// They are applied by `pnpm db:migrate` (and Railway's pre-deploy), not by drizzle-kit.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/adapters/database/schema.ts',
  out: './src/adapters/database/migrations',
});
