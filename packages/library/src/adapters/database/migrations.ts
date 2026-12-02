import { fileURLToPath } from 'node:url';

/** Library's Drizzle migrations, applied by `pnpm db:migrate` and Railway's pre-deploy. */
export const libraryMigrations = {
  name: 'library',
  folder: fileURLToPath(new URL('./migrations', import.meta.url)),
};
