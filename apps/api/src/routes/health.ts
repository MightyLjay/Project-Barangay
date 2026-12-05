import { Router } from 'express';
import type { HealthResponse } from '@barangay/shared';

// npm sets this when the server is started through an npm script.
const VERSION = process.env.npm_package_version ?? '0.0.0';

export const healthRouter = Router();

/** Tiny on purpose: phones on 2G call this to check whether the server is reachable. */
healthRouter.get('/health', (_req, res) => {
  const body: HealthResponse = {
    ok: true,
    serverTime: new Date().toISOString(),
    version: VERSION,
  };
  res.set('Cache-Control', 'no-store').json(body);
});
