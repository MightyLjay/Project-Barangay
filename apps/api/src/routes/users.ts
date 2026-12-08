import { Router } from 'express';
import { and, asc, desc, eq, inArray, lt } from 'drizzle-orm';
import {
  AuditLogQuerySchema,
  CreateUserRequestSchema,
  UpdateUserRequestSchema,
  type AuditLogEntry,
  type StaffUser,
} from '@barangay/shared';
import type { AppContext } from '../context';
import type { Db, Tx } from '../db/client';
import { auditLogs, barangays, staffSessions, userBarangays, users } from '../db/schema';
import { hashPassword } from '../auth/crypto';
import { notInDemo, requireStaff } from '../auth/middleware';
import { auditFrom, writeAudit } from '../audit';
import { HttpError, isUuid, parseInput } from '../http';

async function toStaffUser(db: Db | Tx, user: typeof users.$inferSelect): Promise<StaffUser> {
  const links = await db
    .select({ id: userBarangays.barangayId })
    .from(userBarangays)
    .where(eq(userBarangays.userId, user.id));
  return {
    id: user.id,
    orgId: user.orgId,
    name: user.name,
    email: user.email,
    role: user.role,
    barangayIds: links.map((link) => link.id).sort((a, b) => a - b),
    isActive: user.isActive,
  };
}

/** Barangay ids must exist and belong to the admin's organization. */
async function assertBarangaysInOrg(db: Db | Tx, orgId: number, ids: number[]) {
  if (ids.length === 0) return;
  const found = await db
    .select({ id: barangays.id })
    .from(barangays)
    .where(and(eq(barangays.orgId, orgId), inArray(barangays.id, ids)));
  if (found.length !== new Set(ids).size) {
    throw new HttpError(400, 'validation_error', 'Unknown barangay', [
      { path: 'barangayIds', message: 'One or more barangays do not exist' },
    ]);
  }
}

async function setBarangays(db: Db | Tx, userId: string, ids: number[]) {
  await db.delete(userBarangays).where(eq(userBarangays.userId, userId));
  const unique = [...new Set(ids)];
  if (unique.length > 0) {
    await db.insert(userBarangays).values(unique.map((barangayId) => ({ userId, barangayId })));
  }
}

/** Staff accounts and the audit log — admins only. */
export function usersRouter(ctx: AppContext): Router {
  const router = Router();
  router.use(['/users', '/audit-logs'], requireStaff('admin'));

  router.get('/users', async (req, res) => {
    const rows = await ctx.db
      .select()
      .from(users)
      .where(eq(users.orgId, req.staff!.orgId))
      .orderBy(asc(users.name));
    res.json(await Promise.all(rows.map((row) => toStaffUser(ctx.db, row))));
  });

  router.post('/users', notInDemo(ctx), async (req, res) => {
    const input = parseInput(CreateUserRequestSchema, req.body);
    const orgId = req.staff!.orgId;

    const created = await ctx.db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, input.email));
      if (existing)
        throw new HttpError(409, 'email_taken', 'An account with this email already exists');
      await assertBarangaysInOrg(tx, orgId, input.barangayIds);

      const [user] = await tx
        .insert(users)
        .values({
          orgId,
          name: input.name,
          email: input.email,
          role: input.role,
          passwordHash: await hashPassword(input.password),
        })
        .returning();
      await setBarangays(tx, user!.id, input.barangayIds);
      const result = await toStaffUser(tx, user!);
      await writeAudit(tx, {
        ...auditFrom(req),
        action: 'user.create',
        entityType: 'user',
        entityId: result.id,
        after: result,
      });
      return result;
    });
    res.status(201).json(created);
  });

  router.patch('/users/:id', notInDemo(ctx), async (req, res) => {
    const input = parseInput(UpdateUserRequestSchema, req.body);
    const staff = req.staff!;
    const userId = String(req.params.id);
    if (!isUuid(userId)) throw new HttpError(404, 'not_found', 'User not found');

    if (
      userId === staff.id &&
      (input.isActive === false || (input.role && input.role !== 'admin'))
    ) {
      throw new HttpError(400, 'self_lockout', 'You cannot deactivate or demote your own account');
    }

    const updated = await ctx.db.transaction(async (tx) => {
      const [current] = await tx
        .select()
        .from(users)
        .where(and(eq(users.id, userId), eq(users.orgId, staff.orgId)));
      if (!current) throw new HttpError(404, 'not_found', 'No such user');
      const before = await toStaffUser(tx, current);

      const [row] = await tx
        .update(users)
        .set({
          name: input.name ?? current.name,
          role: input.role ?? current.role,
          isActive: input.isActive ?? current.isActive,
          passwordHash: input.password ? await hashPassword(input.password) : current.passwordHash,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning();
      if (input.barangayIds) {
        await assertBarangaysInOrg(tx, staff.orgId, input.barangayIds);
        await setBarangays(tx, userId, input.barangayIds);
      }
      // A new password or deactivation signs the person out everywhere.
      if (input.password || input.isActive === false) {
        await tx.delete(staffSessions).where(eq(staffSessions.userId, userId));
      }

      const after = await toStaffUser(tx, row!);
      await writeAudit(tx, {
        ...auditFrom(req),
        action: 'user.update',
        entityType: 'user',
        entityId: userId,
        before,
        after: { ...after, passwordChanged: Boolean(input.password) },
      });
      return after;
    });
    res.json(updated);
  });

  router.get('/audit-logs', async (req, res) => {
    // Whole numbers only: "1.5" or "-5" would reach the query (an error, or no limit at all).
    const { limit, before: beforeId } = AuditLogQuerySchema.parse(req.query);
    const rows = await ctx.db
      .select({ log: auditLogs, actorName: users.name })
      .from(auditLogs)
      .leftJoin(users, eq(users.id, auditLogs.actorUserId))
      .where(
        and(
          eq(auditLogs.orgId, req.staff!.orgId),
          beforeId ? lt(auditLogs.id, beforeId) : undefined,
        ),
      )
      .orderBy(desc(auditLogs.id))
      .limit(limit);
    const body: AuditLogEntry[] = rows.map(({ log, actorName }) => ({
      id: log.id,
      actorUserId: log.actorUserId,
      actorName,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      before: log.before,
      after: log.after,
      // The public demo's visitors share one admin account: they must not see each other's
      // addresses (DESIGN §10).
      ip: ctx.env.DEMO_MODE ? null : log.ip,
      createdAt: log.createdAt.toISOString(),
    }));
    res.json(body);
  });

  return router;
}
