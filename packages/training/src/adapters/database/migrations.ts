import { fileURLToPath } from 'node:url';

/** Training's Drizzle migrations, applied by `pnpm db:migrate` and Railway's pre-deploy. */
export const trainingMigrations = {
  name: 'training',
  folder: fileURLToPath(new URL('./migrations', import.meta.url)),
};
