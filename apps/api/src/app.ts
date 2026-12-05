import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { API_PREFIX } from '@barangay/shared';
import type { Env } from './env';
import { healthRouter } from './routes/health';
import { errorHandler, notFound } from './middleware/errors';

/**
 * Builds the Express app without starting it. Keeping this separate from server.ts lets
 * tests create an app and send requests to it without opening a real port.
 */
export function createApp(env: Env) {
  const app = express();

  // Hosts like Render and Fly put a proxy in front of us; trust one hop so req.ip is the client.
  app.set('trust proxy', 1);

  app.use(helmet()); // safe default security headers
  app.use(cors({ origin: env.CORS_ORIGINS.split(',').map((origin) => origin.trim()) }));
  app.use(compression()); // gzip responses — big savings on 2G
  // Our payloads are tiny by design (DESIGN §7). A small limit also blocks abuse.
  app.use(express.json({ limit: '32kb' }));

  app.use(API_PREFIX, healthRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
