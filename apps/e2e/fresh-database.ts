// Run before the API starts: drops and recreates the flows' own database (E2E_DATABASE_URL),
// connecting through TEST_DATABASE_URL's server. The adapter suites leave rows in the test database
// that the content sync would refuse, and every flow should start from what a fresh deploy has.
import { Client } from 'pg';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set.`);
  return value;
}

const server = required('TEST_DATABASE_URL');
const name = new URL(required('E2E_DATABASE_URL')).pathname.slice(1);
if (!/^\w+$/.test(name)) throw new Error(`Refusing to recreate a database named ${JSON.stringify(name)}.`);

const client = new Client({ connectionString: server });
await client.connect();
try {
  await client.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
  await client.query(`CREATE DATABASE "${name}"`);
  console.log(`created ${name}`);
} finally {
  await client.end();
}
