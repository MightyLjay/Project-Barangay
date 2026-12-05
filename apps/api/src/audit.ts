import type { Request } from 'express';
import type { Db, Tx } from './db/client';
import { auditLogs } from './db/schema';

type AuditEntry = {
  orgId: number | null;
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  before?: unknown;
  after?: unknown;
  ip?: string | null;
};

/**
 * Records a staff action (Data Privacy Act accountability). Call it inside the same
 * transaction as the change, so the change and its audit entry succeed or fail together.
 * Never pass passwords, password hashes, tokens or device secrets.
 */
export async function writeAudit(db: Db | Tx, entry: AuditEntry): Promise<void> {
  await db.insert(auditLogs).values({
    orgId: entry.orgId,
    actorUserId: entry.actorUserId,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId == null ? null : String(entry.entityId),
    before: entry.before ?? null,
    after: entry.after ?? null,
    ip: entry.ip ?? null,
  });
}

/** Shortcut for the common case: the signed-in staff member did something. */
export function auditFrom(req: Request) {
  const staff = req.staff;
  return {
    orgId: staff?.orgId ?? null,
    actorUserId: staff?.id ?? null,
    ip: req.ip ?? null,
  };
}
