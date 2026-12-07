import { z } from 'zod';

/** Empty strings in .env files mean "not set". */
const optional = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined));

export const SMS_PROVIDERS = ['console', 'android-gateway', 'semaphore'] as const;

export const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  /** Comma-separated web origins allowed to call the API from a browser. */
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:4173'),

  // ── Database ──
  /** Real PostgreSQL. When unset (development only) a local PGlite database is used instead. */
  DATABASE_URL: optional,
  PGLITE_DIR: z.string().default('.data/pglite'),
  /** The organization residents see in Phase 1 (single tenant). */
  DEFAULT_ORG_SLUG: z.string().default('demo'),

  // ── Staff sessions ──
  SESSION_TTL_DAYS: z.coerce.number().int().positive().default(14),

  // ── Demo data (development only) ──
  SEED_ADMIN_EMAIL: optional,
  SEED_ADMIN_PASSWORD: optional,
  SEED_RESPONDER_EMAIL: optional,
  SEED_RESPONDER_PASSWORD: optional,

  // ── SMS ──
  /** Sends replies to residents' texts. `console` only prints them (development). */
  SMS_PROVIDER: z.enum(SMS_PROVIDERS).default('console'),
  /** Sends broadcasts (bulk). Often Semaphore while replies go through the gateway phone. */
  SMS_BULK_PROVIDER: z.enum(SMS_PROVIDERS).default('console'),
  /** Secret the inbound webhook URL must carry: /api/v1/webhooks/sms/inbound?token=… */
  SMS_WEBHOOK_TOKEN: optional,
  /** Or: the gateway app's webhook signing key (Settings → Webhooks), checked on every call. */
  SMS_WEBHOOK_SIGNING_KEY: optional,
  /** Most replies one number gets per hour, so a stuck phone or a prankster can't drain credits. */
  SMS_REPLY_LIMIT_PER_HOUR: z.coerce.number().int().positive().default(10),
  SMS_GATEWAY_URL: z.string().default('https://api.sms-gate.app/3rdparty/v1'),
  SMS_GATEWAY_LOGIN: optional,
  SMS_GATEWAY_PASSWORD: optional,
  SEMAPHORE_API_KEY: optional,
  SEMAPHORE_SENDER_NAME: optional,
  /** Your negotiated price per SMS segment, used only for the broadcast cost estimate. */
  SMS_COST_PER_SEGMENT: z.coerce.number().nonnegative().default(0),
});

export type Env = z.infer<typeof EnvSchema>;

/** Validates settings; throws a readable error listing every problem. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const parsed = EnvSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
  }
  const env = parsed.data;
  if (env.NODE_ENV === 'production' && !env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required in production (PGlite is for development only).');
  }
  if (
    env.NODE_ENV === 'production' &&
    env.SMS_PROVIDER !== 'console' &&
    !env.SMS_WEBHOOK_TOKEN &&
    !env.SMS_WEBHOOK_SIGNING_KEY
  ) {
    throw new Error(
      'SMS_WEBHOOK_TOKEN or SMS_WEBHOOK_SIGNING_KEY is required when a real SMS provider is configured.',
    );
  }
  for (const [name, provider] of [
    ['SMS_PROVIDER', env.SMS_PROVIDER],
    ['SMS_BULK_PROVIDER', env.SMS_BULK_PROVIDER],
  ] as const) {
    if (provider === 'android-gateway' && (!env.SMS_GATEWAY_LOGIN || !env.SMS_GATEWAY_PASSWORD)) {
      throw new Error(`${name}=android-gateway needs SMS_GATEWAY_LOGIN and SMS_GATEWAY_PASSWORD.`);
    }
    if (provider === 'semaphore' && !env.SEMAPHORE_API_KEY) {
      throw new Error(`${name}=semaphore needs SEMAPHORE_API_KEY.`);
    }
  }
  return env;
}

/** Loads apps/api/.env if present (built into Node — no dotenv needed), then validates. */
export function loadEnv(): Env {
  try {
    process.loadEnvFile();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  return parseEnv(process.env);
}
