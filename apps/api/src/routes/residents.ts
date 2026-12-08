import { Router } from 'express';
import { eq } from 'drizzle-orm';
import type { AppContext } from '../context';
import { checkIns, helpRequests, householdMembers, residents } from '../db/schema';
import { requireResident } from '../auth/middleware';
import { writeAudit } from '../audit';

/**
 * A resident's own data. Registration and profile changes go through the outbox
 * (`/sync/push`, op `resident.upsert`) so they work offline; this router holds what must
 * happen online.
 */
export function residentsRouter(ctx: AppContext): Router {
  const router = Router();

  /**
   * "Remove my information" (Data Privacy Act right to erasure). Names and phone numbers are
   * removed everywhere; the anonymous records stay so incident counts remain correct.
   * The phone can never sign in again with its old token.
   */
  router.delete('/residents/me', requireResident, async (req, res) => {
    const resident = req.resident!;
    await ctx.db.transaction(async (tx) => {
      // Names go; the member ids stay (now nameless), so a household of four still counts as
      // four people in the dashboard's latest-status-per-person totals.
      await tx
        .update(checkIns)
        .set({ personName: null })
        .where(eq(checkIns.residentId, resident.id));
      await tx
        .update(helpRequests)
        .set({ reporterName: null, reporterPhone: null, updatedAt: new Date() })
        .where(eq(helpRequests.residentId, resident.id));
      await tx
        .update(householdMembers)
        .set({ name: '', updatedAt: new Date() })
        .where(eq(householdMembers.residentId, resident.id));
      await tx
        .update(residents)
        .set({
          displayName: null,
          phone: null,
          deviceTokenHash: null,
          smsAlerts: false,
          smsOptOut: true,
          updatedAt: new Date(),
        })
        .where(eq(residents.id, resident.id));
      await writeAudit(tx, {
        orgId: resident.orgId,
        actorUserId: null,
        action: 'resident.erase',
        entityType: 'resident',
        entityId: resident.id,
        ip: req.ip ?? null,
      });
    });
    res.status(204).end();
  });

  return router;
}
