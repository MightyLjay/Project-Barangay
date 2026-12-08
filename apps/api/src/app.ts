import express, { Router } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { API_PREFIX } from '@barangay/shared';
import type { AppContext } from './context';
import { authenticate } from './auth/middleware';
import { healthRouter } from './routes/health';
import { authRouter } from './routes/auth';
import { usersRouter } from './routes/users';
import { bootstrapRouter } from './routes/bootstrap';
import { facilitiesRouter } from './routes/facilities';
import { referenceRouter } from './routes/reference';
import { syncRouter } from './routes/sync';
import { residentsRouter } from './routes/residents';
import { helpRequestsRouter } from './routes/help-requests';
import { dashboardRouter } from './routes/dashboard';
import { smsRouter } from './routes/sms';
import { broadcastsRouter } from './routes/broadcasts';
import { BootstrapCache } from './cache';
import { errorHandler, notFound } from './middleware/errors';

/**
 * Builds the Express app without starting it. Keeping this separate from server.ts lets
 * tests create an app (with an in-memory database) and send requests to it.
 */
/** `bootstrapCache` is passed in by the server so the public demo can clear it after a reset. */
export function createApp(ctx: AppContext, bootstrapCache = new BootstrapCache()) {
  const app = express();

  // Hosts like Render and Fly put a proxy in front of us; trust one hop so req.ip is the client.
  app.set('trust proxy', 1);

  app.use(helmet()); // safe default security headers
  app.use(cors({ origin: ctx.env.CORS_ORIGINS.split(',').map((origin) => origin.trim()) }));
  app.use(compression()); // gzip responses — big savings on 2G
  // The SMS gateway may deliver a batch of texts that piled up while its phone was offline (up
  // to 100 × 2,000 characters). Refusing it would refuse every retry too: those HELP texts would
  // never arrive. Only this path takes more, and the route checks its secret before using it.
  app.use(
    `${API_PREFIX}/webhooks`,
    express.json({
      limit: '512kb',
      // Webhook signatures are computed over the exact bytes sent, so keep them.
      verify: (req, _res, buffer) => {
        (req as express.Request).rawBody = buffer;
      },
    }),
  );
  // Everything else is tiny by design (DESIGN §7). A small limit also blocks abuse. (A body the
  // webhook parser already read is skipped here.)
  app.use(express.json({ limit: '32kb' }));

  const api = Router();
  // Public demo, during the nightly rebuild (a few seconds): "try again shortly". Phones treat a
  // 503 as "server unreachable" and retry by themselves, so nobody sees half-built data.
  api.use((req, res, next) => {
    if (!ctx.resetting || req.path === '/health') return next();
    res
      .set('Retry-After', '30')
      .status(503)
      .json({ error: 'resetting', message: 'The demo is being rebuilt. Try again in a minute.' });
  });
  api.use(authenticate(ctx));
  api.use(healthRouter);
  api.use(bootstrapRouter(ctx, bootstrapCache));
  api.use(authRouter(ctx));
  api.use(usersRouter(ctx));
  api.use(facilitiesRouter(ctx, bootstrapCache));
  api.use(referenceRouter(ctx, bootstrapCache));
  api.use(syncRouter(ctx));
  api.use(residentsRouter(ctx));
  api.use(helpRequestsRouter(ctx));
  api.use(dashboardRouter(ctx));
  api.use(smsRouter(ctx));
  api.use(broadcastsRouter(ctx, bootstrapCache));
  app.use(API_PREFIX, api);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
