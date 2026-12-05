import { defineConfig } from 'drizzle-kit';

// Only used to GENERATE migration files from src/db/schema.ts. Migrations are APPLIED by the
// API itself on startup (src/db/client.ts), against Postgres or the local PGlite database.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
});
