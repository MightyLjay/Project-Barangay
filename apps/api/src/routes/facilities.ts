import { Router } from 'express';
import { and, asc, eq, sql } from 'drizzle-orm';
import {
  CreateFacilityRequestSchema,
  HeadcountChangeRequestSchema,
  RESPONDER_FACILITY_FIELDS,
  UpdateFacilityRequestSchema,
} from '@barangay/shared';
import type { AppContext } from '../context';
import type { BootstrapCache } from '../cache';
import type { StaffPrincipal } from '../auth/middleware';
import type { Db, Tx } from '../db/client';
import { barangays, facilities } from '../db/schema';
import { requireStaff } from '../auth/middleware';
import { auditFrom, writeAudit } from '../audit';
import { HttpError, idParam, parseInput } from '../http';
import { archivedAtFrom, toFacility } from '../mappers';

export async function assertBarangayInOrg(db: Db | Tx, orgId: number, barangayId: number) {
  const [row] = await db
    .select({ id: barangays.id })
    .from(barangays)
    .where(and(eq(barangays.id, barangayId), eq(barangays.orgId, orgId)));
  if (!row) {
    throw new HttpError(400, 'validation_error', 'Unknown barangay', [
      { path: 'barangayId', message: 'This barangay does not exist' },
    ]);
  }
}

/** Responders may only update facilities in the barangays they cover. */
function assertCanEdit(staff: StaffPrincipal, facility: { barangayId: number }) {
  if (staff.role === 'admin') return;
  if (!staff.barangayIds.includes(facility.barangayId)) {
    throw new HttpError(403, 'out_of_scope', 'This facility is outside your assigned barangays');
  }
}

/**
 * Evacuation centers and relief points.
 * Admins create and edit everything; responders update headcount, status, schedule and
 * available items for facilities in their barangays.
 */
export function facilitiesRouter(ctx: AppContext, cache: BootstrapCache): Router {
  const router = Router();
  router.use('/facilities', requireStaff());

  router.get('/facilities', async (req, res) => {
    const rows = await ctx.db
      .select()
      .from(facilities)
      .where(eq(facilities.orgId, req.staff!.orgId))
      .orderBy(asc(facilities.name));
    res.json(rows.map(toFacility));
  });

  router.post('/facilities', requireStaff('admin'), async (req, res) => {
    const input = parseInput(CreateFacilityRequestSchema, req.body);
    const staff = req.staff!;
    const created = await ctx.db.transaction(async (tx) => {
      await assertBarangayInOrg(tx, staff.orgId, input.barangayId);
      const [row] = await tx
        .insert(facilities)
        .values({ ...input, orgId: staff.orgId, updatedBy: staff.id })
        .returning();
      const facility = toFacility(row!);
      await writeAudit(tx, {
        ...auditFrom(req),
        action: 'facility.create',
        entityType: 'facility',
        entityId: facility.id,
        after: facility,
      });
      return facility;
    });
    cache.invalidate(staff.orgId);
    res.status(201).json(created);
  });

  router.patch('/facilities/:id', async (req, res) => {
    const id = idParam(req.params.id);
    const { version, archived, ...changes } = parseInput(UpdateFacilityRequestSchema, req.body);
    const staff = req.staff!;

    if (staff.role !== 'admin') {
      const allowed: readonly string[] = RESPONDER_FACILITY_FIELDS;
      const forbidden = Object.keys(changes).filter((key) => !allowed.includes(key));
      if (archived !== undefined) forbidden.push('archived');
      if (forbidden.length > 0) {
        throw new HttpError(
          403,
          'forbidden',
          'Only an admin can change these fields',
          forbidden.map((path) => ({ path, message: 'Admin only' })),
        );
      }
    }

    const updated = await ctx.db.transaction(async (tx) => {
      const [current] = await tx
        .select()
        .from(facilities)
        .where(and(eq(facilities.id, id), eq(facilities.orgId, staff.orgId)));
      if (!current) throw new HttpError(404, 'not_found', 'No such facility');
      assertCanEdit(staff, current);
      if (changes.barangayId) await assertBarangayInOrg(tx, staff.orgId, changes.barangayId);

      // Only succeeds if nobody saved a newer version since this person loaded the form.
      const [row] = await tx
        .update(facilities)
        .set({
          ...changes,
          archivedAt: archivedAtFrom(archived, current.archivedAt),
          version: current.version + 1,
          updatedBy: staff.id,
          updatedAt: new Date(),
        })
        .where(and(eq(facilities.id, id), eq(facilities.version, version)))
        .returning();
      if (!row) {
        throw new HttpError(
          409,
          'version_conflict',
          'Someone else updated this facility. Review the latest details and try again.',
          undefined,
          { current: toFacility(current) },
        );
      }

      const after = toFacility(row);
      await writeAudit(tx, {
        ...auditFrom(req),
        action: 'facility.update',
        entityType: 'facility',
        entityId: id,
        before: toFacility(current),
        after,
      });
      return after;
    });
    cache.invalidate(staff.orgId);
    res.json(updated);
  });

  /** Atomic +/- so two registration desks counting at once never overwrite each other. */
  router.post('/facilities/:id/headcount', async (req, res) => {
    const id = idParam(req.params.id);
    const { delta } = parseInput(HeadcountChangeRequestSchema, req.body);
    const staff = req.staff!;

    const updated = await ctx.db.transaction(async (tx) => {
      const [current] = await tx
        .select()
        .from(facilities)
        .where(and(eq(facilities.id, id), eq(facilities.orgId, staff.orgId)));
      if (!current) throw new HttpError(404, 'not_found', 'No such facility');
      assertCanEdit(staff, current);

      const [row] = await tx
        .update(facilities)
        .set({
          headcount: sql`greatest(coalesce(${facilities.headcount}, 0) + ${delta}, 0)`,
          version: sql`${facilities.version} + 1`,
          updatedBy: staff.id,
          updatedAt: new Date(),
        })
        .where(eq(facilities.id, id))
        .returning();
      const after = toFacility(row!);
      await writeAudit(tx, {
        ...auditFrom(req),
        action: 'facility.headcount',
        entityType: 'facility',
        entityId: id,
        before: { headcount: current.headcount },
        after: { headcount: after.headcount, delta },
      });
      return after;
    });
    cache.invalidate(staff.orgId);
    res.json(updated);
  });

  return router;
}
