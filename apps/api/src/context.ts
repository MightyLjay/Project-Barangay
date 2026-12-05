import type { Env } from './env';
import type { Db } from './db/client';

/** Everything a route needs, passed in explicitly (no globals) so tests can build their own. */
export type AppContext = {
  env: Env;
  db: Db;
  /** The organization residents belong to in Phase 1 (single tenant). */
  defaultOrgId: number;
};
