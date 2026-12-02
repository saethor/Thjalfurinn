import { fileURLToPath } from 'node:url';

/** Shared's Drizzle migrations, applied by `pnpm db:migrate` and Railway's pre-deploy. */
export const sharedMigrations = {
  name: 'shared',
  folder: fileURLToPath(new URL('./migrations', import.meta.url)),
};
