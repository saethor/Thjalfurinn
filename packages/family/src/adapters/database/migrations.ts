import { fileURLToPath } from 'node:url';

/** Family's Drizzle migrations, applied by `pnpm db:migrate` and Railway's pre-deploy. */
export const familyMigrations = {
  name: 'family',
  folder: fileURLToPath(new URL('./migrations', import.meta.url)),
};
