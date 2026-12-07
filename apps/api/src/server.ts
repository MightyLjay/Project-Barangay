import { eq } from 'drizzle-orm';
import { loadEnv, type Env } from './env';
import { createDatabase } from './db/client';
import { seedDemoData } from './db/seed';
import { organizations } from './db/schema';
import { createApp } from './app';
import { createSmsProviders } from './sms/providers';
import { startSmsWorker } from './sms/queue';

let env: Env;
try {
  env = loadEnv();
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}

const database = await createDatabase({
  databaseUrl: env.DATABASE_URL,
  pgliteDir: env.DATABASE_URL ? undefined : env.PGLITE_DIR,
});
await database.migrate(); // applies any new files in apps/api/drizzle/ — safe to run every start
console.log(
  `Database: ${database.kind === 'pglite' ? `PGlite (${env.PGLITE_DIR})` : 'PostgreSQL'}`,
);

// In development, create the demo organization on first run so `npm run dev` just works.
if (env.NODE_ENV === 'development') {
  await seedDemoData(database.db, {
    orgSlug: env.DEFAULT_ORG_SLUG,
    adminEmail: env.SEED_ADMIN_EMAIL,
    adminPassword: env.SEED_ADMIN_PASSWORD,
    responderEmail: env.SEED_RESPONDER_EMAIL,
    responderPassword: env.SEED_RESPONDER_PASSWORD,
    log: console.log,
  });
}

const [org] = await database.db
  .select({ id: organizations.id })
  .from(organizations)
  .where(eq(organizations.slug, env.DEFAULT_ORG_SLUG));
if (!org) {
  console.error(
    `Organization "${env.DEFAULT_ORG_SLUG}" does not exist. Create it first ` +
      '(development: npm run db:seed -w @barangay/api).',
  );
  process.exit(1);
}

const app = createApp({ env, db: database.db, defaultOrgId: org.id });

// Sends queued texts (replies now, broadcasts in Step 9) through the configured providers.
const smsProviders = createSmsProviders(env);
const stopSmsWorker = startSmsWorker(database.db, smsProviders);
console.log(`SMS: replies via ${env.SMS_PROVIDER}, bulk via ${env.SMS_BULK_PROVIDER}`);

const server = app.listen(env.PORT, (error) => {
  if (error) {
    console.error(`Could not start on port ${env.PORT}:`, error.message);
    process.exit(1);
  }
  console.log(`API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

// Hosts send SIGTERM when redeploying: stop taking new requests, finish current ones, close the DB.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    stopSmsWorker();
    server.close(async () => {
      await database.close();
      process.exit(0);
    });
  });
}
