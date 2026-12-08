import { Router } from 'express';
import { and, asc, desc, eq, gte, inArray, isNull, ne, sql } from 'drizzle-orm';
import {
  CreateBarangayRequestSchema,
  CreateHotlineRequestSchema,
  CreateIncidentRequestSchema,
  OPEN_HELP_STATUSES,
  UpdateBarangayRequestSchema,
  UpdateHotlineRequestSchema,
  UpdateIncidentRequestSchema,
  UpdateOrganizationRequestSchema,
} from '@barangay/shared';
import type { AppContext } from '../context';
import type { BootstrapCache } from '../cache';
import type { Tx } from '../db/client';
import {
  barangays,
  checkIns,
  helpRequests,
  hotlines,
  incidents,
  organizations,
} from '../db/schema';
import { notInDemo, requireStaff } from '../auth/middleware';
import { auditFrom, writeAudit } from '../audit';
import { HttpError, idParam, parseInput } from '../http';
import { archivedAtFrom, toBarangay, toHotline, toIncident } from '../mappers';
import { assertBarangayInOrg } from './facilities';

/** I'm Safe check-ins this recent, with no incident yet, are counted in a newly declared one. */
const ADOPT_CHECK_INS_MS = 24 * 60 * 60_000;

async function assertBarangayNameFree(tx: Tx, orgId: number, name: string, exceptId?: number) {
  const [clash] = await tx
    .select({ id: barangays.id })
    .from(barangays)
    .where(
      and(
        eq(barangays.orgId, orgId),
        sql`lower(${barangays.name}) = lower(${name})`,
        exceptId ? ne(barangays.id, exceptId) : undefined,
      ),
    );
  if (clash) throw new HttpError(409, 'name_taken', 'A barangay with this name already exists');
}

/**
 * Organization settings, barangays, hotlines and incidents. Staff can read; admins change.
 * Every change is audited and refreshes the public `/bootstrap` data.
 */
export function referenceRouter(ctx: AppContext, cache: BootstrapCache): Router {
  const router = Router();
  router.use(['/organization', '/barangays', '/hotlines', '/incidents'], requireStaff());
  const admin = requireStaff('admin');

  // ── Organization ───────────────────────────────────────────────────────────────────────────
  router.patch('/organization', admin, notInDemo(ctx), async (req, res) => {
    const input = parseInput(UpdateOrganizationRequestSchema, req.body);
    const orgId = req.staff!.orgId;
    const result = await ctx.db.transaction(async (tx) => {
      const [before] = await tx.select().from(organizations).where(eq(organizations.id, orgId));
      const [row] = await tx
        .update(organizations)
        .set({
          ...input,
          // An emptied contact box means "none"; leaving the field out keeps what is saved.
          ...(input.privacyContact !== undefined && {
            privacyContact: input.privacyContact || null,
          }),
          updatedAt: new Date(),
        })
        .where(eq(organizations.id, orgId))
        .returning();
      const after = {
        slug: row!.slug,
        name: row!.name,
        smsNumber: row!.smsNumber,
        privacyContact: row!.privacyContact,
      };
      await writeAudit(tx, {
        ...auditFrom(req),
        action: 'organization.update',
        entityType: 'organization',
        entityId: orgId,
        before: {
          name: before!.name,
          smsNumber: before!.smsNumber,
          privacyContact: before!.privacyContact,
        },
        after,
      });
      return after;
    });
    cache.invalidate(orgId);
    res.json(result);
  });

  // ── Barangays ──────────────────────────────────────────────────────────────────────────────
  router.get('/barangays', async (req, res) => {
    const rows = await ctx.db
      .select()
      .from(barangays)
      .where(eq(barangays.orgId, req.staff!.orgId))
      .orderBy(asc(barangays.name));
    res.json(rows.map(toBarangay));
  });

  router.post('/barangays', admin, async (req, res) => {
    const input = parseInput(CreateBarangayRequestSchema, req.body);
    const orgId = req.staff!.orgId;
    const created = await ctx.db.transaction(async (tx) => {
      await assertBarangayNameFree(tx, orgId, input.name);
      const [row] = await tx
        .insert(barangays)
        .values({ ...input, orgId })
        .returning();
      const result = toBarangay(row!);
      await writeAudit(tx, {
        ...auditFrom(req),
        action: 'barangay.create',
        entityType: 'barangay',
        entityId: result.id,
        after: result,
      });
      return result;
    });
    cache.invalidate(orgId);
    res.status(201).json(created);
  });

  router.patch('/barangays/:id', admin, async (req, res) => {
    const id = idParam(req.params.id);
    const { archived, ...changes } = parseInput(UpdateBarangayRequestSchema, req.body);
    const orgId = req.staff!.orgId;
    const updated = await ctx.db.transaction(async (tx) => {
      const [current] = await tx
        .select()
        .from(barangays)
        .where(and(eq(barangays.id, id), eq(barangays.orgId, orgId)));
      if (!current) throw new HttpError(404, 'not_found', 'No such barangay');
      if (changes.name) await assertBarangayNameFree(tx, orgId, changes.name, id);
      const [row] = await tx
        .update(barangays)
        .set({
          ...changes,
          archivedAt: archivedAtFrom(archived, current.archivedAt),
          updatedAt: new Date(),
        })
        .where(eq(barangays.id, id))
        .returning();
      const after = toBarangay(row!);
      await writeAudit(tx, {
        ...auditFrom(req),
        action: 'barangay.update',
        entityType: 'barangay',
        entityId: id,
        before: toBarangay(current),
        after,
      });
      return after;
    });
    cache.invalidate(orgId);
    res.json(updated);
  });

  // ── Hotlines ───────────────────────────────────────────────────────────────────────────────
  router.get('/hotlines', async (req, res) => {
    const rows = await ctx.db
      .select()
      .from(hotlines)
      .where(eq(hotlines.orgId, req.staff!.orgId))
      .orderBy(asc(hotlines.sortOrder), asc(hotlines.label));
    res.json(rows.map(toHotline));
  });

  router.post('/hotlines', admin, async (req, res) => {
    const input = parseInput(CreateHotlineRequestSchema, req.body);
    const orgId = req.staff!.orgId;
    const created = await ctx.db.transaction(async (tx) => {
      if (input.barangayId) await assertBarangayInOrg(tx, orgId, input.barangayId);
      const [row] = await tx
        .insert(hotlines)
        .values({ ...input, orgId })
        .returning();
      const result = toHotline(row!);
      await writeAudit(tx, {
        ...auditFrom(req),
        action: 'hotline.create',
        entityType: 'hotline',
        entityId: result.id,
        after: result,
      });
      return result;
    });
    cache.invalidate(orgId);
    res.status(201).json(created);
  });

  router.patch('/hotlines/:id', admin, async (req, res) => {
    const id = idParam(req.params.id);
    const { archived, ...changes } = parseInput(UpdateHotlineRequestSchema, req.body);
    const orgId = req.staff!.orgId;
    const updated = await ctx.db.transaction(async (tx) => {
      const [current] = await tx
        .select()
        .from(hotlines)
        .where(and(eq(hotlines.id, id), eq(hotlines.orgId, orgId)));
      if (!current) throw new HttpError(404, 'not_found', 'No such hotline');
      if (changes.barangayId) await assertBarangayInOrg(tx, orgId, changes.barangayId);
      const [row] = await tx
        .update(hotlines)
        .set({
          ...changes,
          archivedAt: archivedAtFrom(archived, current.archivedAt),
          updatedAt: new Date(),
        })
        .where(eq(hotlines.id, id))
        .returning();
      const after = toHotline(row!);
      await writeAudit(tx, {
        ...auditFrom(req),
        action: 'hotline.update',
        entityType: 'hotline',
        entityId: id,
        before: toHotline(current),
        after,
      });
      return after;
    });
    cache.invalidate(orgId);
    res.json(updated);
  });

  // ── Incidents ──────────────────────────────────────────────────────────────────────────────
  router.get('/incidents', async (req, res) => {
    const rows = await ctx.db
      .select()
      .from(incidents)
      .where(eq(incidents.orgId, req.staff!.orgId))
      .orderBy(desc(incidents.startedAt));
    res.json(rows.map(toIncident));
  });

  router.post('/incidents', admin, async (req, res) => {
    const input = parseInput(CreateIncidentRequestSchema, req.body);
    const staff = req.staff!;
    const created = await ctx.db.transaction(async (tx) => {
      const [active] = await tx
        .select({ id: incidents.id, name: incidents.name })
        .from(incidents)
        .where(and(eq(incidents.orgId, staff.orgId), eq(incidents.status, 'active')));
      if (active) {
        throw new HttpError(
          409,
          'incident_active',
          `Close "${active.name}" before starting a new incident`,
        );
      }
      const [row] = await tx
        .insert(incidents)
        .values({ ...input, orgId: staff.orgId, createdBy: staff.id })
        .returning();
      const result = toIncident(row!);

      // People ask for help before anyone declares the emergency. Requests still open and
      // check-ins from the last day belong to this incident too, so the dashboard shows them.
      const now = new Date();
      const adoptedRequests = await tx
        .update(helpRequests)
        .set({ incidentId: result.id, updatedAt: now })
        .where(
          and(
            eq(helpRequests.orgId, staff.orgId),
            isNull(helpRequests.incidentId),
            inArray(helpRequests.status, [...OPEN_HELP_STATUSES]),
          ),
        )
        .returning({ id: helpRequests.id });
      const adoptedCheckIns = await tx
        .update(checkIns)
        .set({ incidentId: result.id })
        .where(
          and(
            eq(checkIns.orgId, staff.orgId),
            isNull(checkIns.incidentId),
            gte(checkIns.receivedAt, new Date(now.getTime() - ADOPT_CHECK_INS_MS)),
          ),
        )
        .returning({ id: checkIns.id });

      await writeAudit(tx, {
        ...auditFrom(req),
        action: 'incident.create',
        entityType: 'incident',
        entityId: result.id,
        after: {
          ...result,
          adoptedHelpRequests: adoptedRequests.length,
          adoptedCheckIns: adoptedCheckIns.length,
        },
      });
      return result;
    });
    cache.invalidate(staff.orgId);
    res.status(201).json(created);
  });

  async function loadIncident(tx: Tx, orgId: number, id: number) {
    const [row] = await tx
      .select()
      .from(incidents)
      .where(and(eq(incidents.id, id), eq(incidents.orgId, orgId)));
    if (!row) throw new HttpError(404, 'not_found', 'No such incident');
    return row;
  }

  router.patch('/incidents/:id', admin, async (req, res) => {
    const id = idParam(req.params.id);
    const input = parseInput(UpdateIncidentRequestSchema, req.body);
    const orgId = req.staff!.orgId;
    const updated = await ctx.db.transaction(async (tx) => {
      const current = await loadIncident(tx, orgId, id);
      const [row] = await tx
        .update(incidents)
        .set({ ...input, updatedAt: new Date() })
        .where(eq(incidents.id, id))
        .returning();
      const after = toIncident(row!);
      await writeAudit(tx, {
        ...auditFrom(req),
        action: 'incident.update',
        entityType: 'incident',
        entityId: id,
        before: toIncident(current),
        after,
      });
      return after;
    });
    cache.invalidate(orgId);
    res.json(updated);
  });

  router.post('/incidents/:id/close', admin, async (req, res) => {
    const id = idParam(req.params.id);
    const orgId = req.staff!.orgId;
    const closed = await ctx.db.transaction(async (tx) => {
      const current = await loadIncident(tx, orgId, id);
      if (current.status === 'closed') return toIncident(current);
      const now = new Date();
      const [row] = await tx
        .update(incidents)
        .set({ status: 'closed', closedAt: now, updatedAt: now })
        .where(eq(incidents.id, id))
        .returning();
      const after = toIncident(row!);
      await writeAudit(tx, {
        ...auditFrom(req),
        action: 'incident.close',
        entityType: 'incident',
        entityId: id,
        before: toIncident(current),
        after,
      });
      return after;
    });
    cache.invalidate(orgId);
    res.json(closed);
  });

  return router;
}
