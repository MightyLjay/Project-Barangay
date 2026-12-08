import path from 'node:path';
import { mkdirSync } from 'node:fs';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema';

/** The database type the rest of the API uses — the same for real Postgres and PGlite. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
/** A transaction handle; has the same query methods as Db. */
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

export type Database = {
  db: Db;
  kind: 'postgres' | 'pglite';
  migrate: () => Promise<void>;
  close: () => Promise<void>;
};

const MIGRATIONS_FOLDER = path.resolve(process.cwd(), 'drizzle');

/**
 * - DATABASE_URL set → real PostgreSQL (production, staging, or a local install).
 * - otherwise → PGlite: real Postgres compiled to WebAssembly, running inside this process.
 *   `pgliteDir` keeps data on disk between restarts; leave it undefined for a throwaway
 *   in-memory database (used by the tests).
 * Drivers are imported on demand so production never loads PGlite and tests never load pg.
 */
export async function createDatabase(options: {
  databaseUrl?: string;
  pgliteDir?: string;
}): Promise<Database> {
  if (options.databaseUrl) {
    const { default: pg } = await import('pg');
    const { drizzle } = await import('drizzle-orm/node-postgres');
    const { migrate } = await import('drizzle-orm/node-postgres/migrator');
    const pool = new pg.Pool({ connectionString: options.databaseUrl, max: 10 });
    const db = drizzle(pool, { schema });
    return {
      db: db as unknown as Db,
      kind: 'postgres',
      migrate: () => migrate(db, { migrationsFolder: MIGRATIONS_FOLDER }),
      close: () => pool.end(),
    };
  }

  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const { migrate } = await import('drizzle-orm/pglite/migrator');
  // "memory://" is PGlite's own name for a throwaway in-memory database (end-to-end tests).
  const onDisk = options.pgliteDir && !options.pgliteDir.startsWith('memory://');
  if (onDisk) mkdirSync(options.pgliteDir!, { recursive: true });
  const client = new PGlite(options.pgliteDir);
  const db = drizzle(client, { schema });
  return {
    db: db as unknown as Db,
    kind: 'pglite',
    migrate: () => migrate(db, { migrationsFolder: MIGRATIONS_FOLDER }),
    close: () => client.close(),
  };
}
