import { fileURLToPath } from 'node:url';

/** Progress's Drizzle migrations, applied by `pnpm db:migrate` and Railway's pre-deploy. */
export const progressMigrations = {
  name: 'progress',
  folder: fileURLToPath(new URL('./migrations', import.meta.url)),
};
