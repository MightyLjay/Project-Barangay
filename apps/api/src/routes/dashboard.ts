import { Router } from 'express';
import { DashboardQuerySchema } from '@barangay/shared';
import type { AppContext } from '../context';
import { requireStaff } from '../auth/middleware';
import { parseInput } from '../http';
import { dashboardSummary } from '../dashboard/summary';

/** Counts for the coordinator's dashboard; responders get their barangays only. */
export function dashboardRouter(ctx: AppContext): Router {
  const router = Router();

  router.get('/dashboard/summary', requireStaff(), async (req, res) => {
    const { incidentId } = parseInput(DashboardQuerySchema, req.query);
    const summary = await dashboardSummary(ctx.db, req.staff!, incidentId);
    // Live numbers: never cached by a browser or a proxy.
    res.set('cache-control', 'no-store').json(summary);
  });

  return router;
}
