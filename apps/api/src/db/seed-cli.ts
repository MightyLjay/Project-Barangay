// npm run db:seed -w @barangay/api — adds demo data to the configured database (never production).
import { loadEnv } from '../env';
import { createDatabase } from './client';
import { seedDemoData } from './seed';

const env = loadEnv();
if (env.NODE_ENV === 'production') {
  console.error('Refusing to seed demo data into a production database.');
  process.exit(1);
}

const database = await createDatabase({
  databaseUrl: env.DATABASE_URL,
  pgliteDir: env.DATABASE_URL ? undefined : env.PGLITE_DIR,
});
await database.migrate();
const result = await seedDemoData(database.db, {
  orgSlug: env.DEFAULT_ORG_SLUG,
  adminEmail: env.SEED_ADMIN_EMAIL,
  adminPassword: env.SEED_ADMIN_PASSWORD,
  responderEmail: env.SEED_RESPONDER_EMAIL,
  responderPassword: env.SEED_RESPONDER_PASSWORD,
  log: console.log,
});
if (!result.created)
  console.log(`Organization "${env.DEFAULT_ORG_SLUG}" already exists — nothing to do.`);
await database.close();
