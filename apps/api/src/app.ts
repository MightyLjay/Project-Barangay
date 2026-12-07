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
export function createApp(ctx: AppContext) {
  const app = express();

  // Hosts like Render and Fly put a proxy in front of us; trust one hop so req.ip is the client.
  app.set('trust proxy', 1);

  app.use(helmet()); // safe default security headers
  app.use(cors({ origin: ctx.env.CORS_ORIGINS.split(',').map((origin) => origin.trim()) }));
  app.use(compression()); // gzip responses — big savings on 2G
  // Our payloads are tiny by design (DESIGN §7). A small limit also blocks abuse.
  app.use(
    express.json({
      limit: '32kb',
      // Webhook signatures are computed over the exact bytes sent, so keep them for those routes.
      verify: (req, _res, buffer) => {
        if (req.url?.includes('/webhooks/')) (req as express.Request).rawBody = buffer;
      },
    }),
  );

  const bootstrapCache = new BootstrapCache();

  const api = Router();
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
