// Read only by the entry points (main.ts, migrate.ts, sync-content.ts, seed.ts) and the test
// suites' setup, at startup (CODING_STANDARDS.md).

/** The environment variable `name`, or stop before any work starts, naming it. */
export function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set (see .env.example).`);
  return value;
}

/** The environment variable `name`, or `undefined` when it isn't set: for a variable whose absence means something. */
export function optional(name: string): string | undefined {
  return process.env[name] || undefined;
}
