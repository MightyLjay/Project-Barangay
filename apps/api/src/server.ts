import { eq } from 'drizzle-orm';
import { loadEnv, type Env } from './env';
import { createDatabase } from './db/client';
import { seedDemoData } from './db/seed';
import { organizations } from './db/schema';
import { createApp } from './app';
import { BootstrapCache } from './cache';
import type { AppContext } from './context';
import { resetDemoIfDue } from './demo/reset';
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

// Public demo: build the fictional municipality, or rebuild it if the daily reset is due. If the
// activity fails half-way the organization is dated back, and the 10-minute check below tries again;
// crashing here would only make the host restart and rebuild in a loop. (With no organization at
// all, the check after this one stops the server with a clear message.)
if (env.DEMO_MODE) {
  try {
    await resetDemoIfDue(database.db, console.log);
  } catch (error) {
    console.error('Demo build failed; trying again in 10 minutes:', error);
  }
}

// In development, create the demo organization on first run so `npm run dev` just works.
if (env.NODE_ENV === 'development' && !env.DEMO_MODE) {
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

const ctx: AppContext = { env, db: database.db, defaultOrgId: org.id };
const bootstrapCache = new BootstrapCache();
const app = createApp(ctx, bootstrapCache);

// The demo checks every 10 minutes whether today's reset is due (a free host may have been asleep
// at 3:00 AM; it also checks when it wakes up, above).
if (env.DEMO_MODE) {
  const timer = setInterval(() => {
    resetDemoIfDue(database.db, console.log, () => {
      ctx.resetting = true;
    })
      .then((reset) => {
        if (!reset) return;
        ctx.defaultOrgId = reset.orgId;
        bootstrapCache.invalidate(reset.orgId);
      })
      .catch((error: unknown) => console.error('Demo reset failed:', error))
      .finally(() => {
        ctx.resetting = false;
      });
  }, 10 * 60_000);
  timer.unref();
}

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
