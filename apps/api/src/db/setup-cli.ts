// npm run db:setup -w @barangay/api -- --slug <slug> --name "<LGU name>" --admin-name "<name>"
//   --admin-email <email> [--type lgu|ngo]
//
// One-time setup of a real organization and its first admin, for a new (production) database.
// Run it from your own computer with DATABASE_URL pointing at that database. It applies the
// migrations first, so it also works on an empty database.
import { parseArgs } from 'node:util';
import { loadEnv } from '../env';
import { createDatabase } from './client';
import { createOrganization } from './setup';

const { values } = parseArgs({
  options: {
    slug: { type: 'string' },
    name: { type: 'string' },
    type: { type: 'string', default: 'lgu' },
    'admin-name': { type: 'string' },
    'admin-email': { type: 'string' },
  },
});

const env = loadEnv();
const database = await createDatabase({
  databaseUrl: env.DATABASE_URL,
  pgliteDir: env.DATABASE_URL ? undefined : env.PGLITE_DIR,
});
try {
  await database.migrate();
  const result = await createOrganization(database.db, {
    slug: values.slug ?? '',
    name: values.name ?? '',
    type: values.type as 'lgu' | 'ngo',
    adminName: values['admin-name'] ?? '',
    adminEmail: values['admin-email'] ?? '',
  });
  console.log(`Created organization "${result.slug}" and its first admin.`);
  console.log(`  Sign in at /staff with: ${result.adminEmail}`);
  console.log(`  Password (shown once, store it in a password manager): ${result.adminPassword}`);
  console.log(`  Set DEFAULT_ORG_SLUG=${result.slug} on the API, then start it.`);
} catch (error) {
  const issues = (error as { issues?: { path: PropertyKey[]; message: string }[] }).issues;
  // adminEmail → --admin-email, the option the person actually typed.
  const option = (key: PropertyKey) =>
    `--${String(key).replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
  console.error(
    issues
      ? `Check the options:\n${issues.map((i) => `  ${option(i.path[0]!)}: ${i.message}`).join('\n')}`
      : (error as Error).message,
  );
  process.exitCode = 1;
} finally {
  await database.close();
}
