import { z } from 'zod';

// Load apps/api/.env if present. Built into Node — no dotenv package needed.
// Real environment variables (set by the host in production) always win over the file.
try {
  process.loadEnvFile();
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  /** Comma-separated web origins allowed to call the API from a browser. */
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:4173'),
});

// Fail fast at startup with a readable message instead of crashing later on a bad value.
const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
