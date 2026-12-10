import { and, asc, desc, eq, gte, inArray, isNull, not, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import {
  OPEN_HELP_STATUSES,
  canTransition,
  type HelpRequestDetail,
  type HelpRequestInput,
  type HelpRequestStatus,
  type StaffEventInput,
  type StaffHelpRequest,
} from '@barangay/shared';
import type { AppContext } from '../context';
import type { Db, Tx } from '../db/client';
import {
  barangays,
  helpRequestEvents,
  helpRequestPhotos,
  helpRequests,
  incidents,
  users,
} from '../db/schema';
import { barangayScope, type StaffPrincipal } from '../auth/middleware';
import { isUuid } from '../http';
import { clampToNow, rejected, type OpOutcome } from '../sync/types';
import { findPossibleDuplicate } from './duplicates';

/** Without a cursor the list holds everything open plus what closed in the last week. */
const RECENT_CLOSED_MS = 7 * 86_400_000;
const LIST_LIMIT = 500;
/** A safety cap only: every open request should be on a responder's phone. */
const OPEN_LIMIT = 5000;
/** Same reasoning as /sync/pull: overlap the previous call so a late commit is never skipped. */
const CURSOR_OVERLAP_MS = 2 * 60_000;

type HelpRow = typeof helpRequests.$inferSelect;

const assignee = alias(users, 'assignee');
const possible = alias(helpRequests, 'possible');

const listColumns = {
  row: helpRequests,
  assignedToName: assignee.name,
  possibleDuplicateRef: possible.refCode,
  cancelRequested: sql<boolean>`exists (
    select 1 from ${helpRequestEvents}
    where ${helpRequestEvents.helpRequestId} = ${helpRequests.id}
      and ${helpRequestEvents.kind} = 'cancel_requested'
  )`,
  hasPhoto: sql<boolean>`exists (
    select 1 from ${helpRequestPhotos}
    where ${helpRequestPhotos.helpRequestId} = ${helpRequests.id}
  )`,
};

function toStaffHelpRequest(r: {
  row: HelpRow;
  assignedToName: string | null;
  possibleDuplicateRef: number | null;
  cancelRequested: boolean;
  hasPhoto: boolean;
}): StaffHelpRequest {
  const { row } = r;
  return {
    id: row.id,
    refCode: row.refCode,
    incidentId: row.incidentId,
    type: row.type,
    status: row.status,
    peopleCount: row.peopleCount,
    barangayId: row.barangayId,
    landmark: row.landmark,
    lat: row.lat,
    lng: row.lng,
    accuracyM: row.accuracyM,
    notes: row.notes,
    reporterName: row.reporterName,
    reporterPhone: row.reporterPhone,
    source: row.source,
    verified: row.verified,
    assignedTo: row.assignedTo,
    assignedToName: r.assignedToName,
    duplicateOf: row.duplicateOf,
    possibleDuplicateOf: row.possibleDuplicateOf,
    possibleDuplicateRef: r.possibleDuplicateRef,
    cancelRequested: Boolean(r.cancelRequested),
    hasPhoto: Boolean(r.hasPhoto),
    clientCreatedAt: row.clientCreatedAt.toISOString(),
    receivedAt: row.receivedAt.toISOString(),
    acknowledgedAt: row.acknowledgedAt?.toISOString() ?? null,
    resolvedAt: row.resolvedAt?.toISOString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Requests this staff member may see: their organization, and for responders their barangays —
 * plus requests with no barangay yet (an SMS that named no place). Those belong to nobody's area,
 * so every responder sees them rather than none.
 */
function scopeCondition(staff: StaffPrincipal) {
  const scope = barangayScope(staff);
  return and(
    eq(helpRequests.orgId, staff.orgId),
    scope === null
      ? undefined
      : or(inArray(helpRequests.barangayId, scope), isNull(helpRequests.barangayId)),
  );
}

/**
 * Joins the possible duplicate only when this staff member may open it. A responder must not be
 * offered "Open #1002" or "Merge into #1002" for a request in a barangay they don't cover.
 */
function possibleInScope(staff: StaffPrincipal) {
  const scope = barangayScope(staff);
  return and(
    eq(possible.id, helpRequests.possibleDuplicateOf),
    scope === null
      ? undefined
      : or(inArray(possible.barangayId, scope), isNull(possible.barangayId)),
  );
}

function hasNoBarangays(staff: StaffPrincipal) {
  const scope = barangayScope(staff);
  return scope !== null && scope.length === 0;
}

/** What the staff member may see, written into the cursor so a change of area is noticed. */
function scopeKey(staff: StaffPrincipal): string {
  const scope = barangayScope(staff);
  return scope === null ? 'all' : [...scope].sort((a, b) => a - b).join('.') || 'none';
}

/**
 * `time~area`, or `exacttime~area~id` in the middle of a run of pages: the database's own
 * timestamp (microseconds) plus the last row's id, so rows that share an instant (an incident
 * adopting hundreds of requests at once) are never skipped between pages.
 */
function makeCursor(at: Date | string, staff: StaffPrincipal, afterId?: string): string {
  const time = typeof at === 'string' ? at : at.toISOString();
  return [time, scopeKey(staff), ...(afterId ? [afterId] : [])].join('~');
}

type Cursor = { at: Date; exact: string; afterId: string | null };

/** Where this staff member continues from, or null to start over (other area, or unreadable). */
function readCursor(cursor: string, staff: StaffPrincipal): Cursor | null {
  const [exact = '', scope, afterId = null] = cursor.split('~');
  const at = new Date(exact);
  if (scope !== scopeKey(staff) || !Number.isFinite(at.getTime())) return null;
  if (afterId !== null && !isUuid(afterId)) return null;
  return { at, exact, afterId };
}

/** The row's update time exactly as stored (microseconds), for a page cursor. */
const exactUpdatedAt = sql<string>`to_char(${helpRequests.updatedAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;

/**
 * The staff list: the full list, or the changes since `since`. Changes come oldest first in
 * pages of LIST_LIMIT (`more`), so a busy hour is never cut short. The full list never cuts an
 * open request: only the week's closed ones are limited.
 */
export async function listHelpRequests(
  db: Db,
  staff: StaffPrincipal,
  since: string | undefined,
): Promise<{
  items: StaffHelpRequest[];
  cursor: string;
  reset?: boolean;
  more?: boolean;
  serverTime: string;
}> {
  const startedAt = Date.now();
  const cursor = makeCursor(new Date(startedAt - CURSOR_OVERLAP_MS), staff);
  const serverTime = new Date(startedAt).toISOString();
  const after = since ? readCursor(since, staff) : null;
  const reset = since !== undefined && after === null ? { reset: true } : {};
  if (hasNoBarangays(staff)) return { items: [], cursor, ...reset, serverTime };

  const select = () =>
    db
      .select(listColumns)
      .from(helpRequests)
      .leftJoin(assignee, eq(assignee.id, helpRequests.assignedTo))
      .leftJoin(possible, possibleInScope(staff));

  if (after) {
    const rows = await db
      .select({ ...listColumns, exactAt: exactUpdatedAt })
      .from(helpRequests)
      .leftJoin(assignee, eq(assignee.id, helpRequests.assignedTo))
      .leftJoin(possible, possibleInScope(staff))
      .where(
        and(
          scopeCondition(staff),
          after.afterId
            ? sql`(${helpRequests.updatedAt}, ${helpRequests.id}) > (${after.exact}::timestamptz, ${after.afterId}::uuid)`
            : gte(helpRequests.updatedAt, after.at),
        ),
      )
      .orderBy(asc(helpRequests.updatedAt), asc(helpRequests.id))
      .limit(LIST_LIMIT);
    const last = rows.at(-1);
    // A full page: the next one starts right after its last row.
    if (rows.length === LIST_LIMIT && last) {
      return {
        items: rows.map(toStaffHelpRequest),
        cursor: makeCursor(last.exactAt, staff, last.row.id),
        more: true,
        serverTime,
      };
    }
    return { items: rows.map(toStaffHelpRequest), cursor, serverTime };
  }

  const isOpen = inArray(helpRequests.status, [...OPEN_HELP_STATUSES]);
  const [open, closed] = await Promise.all([
    select()
      .where(and(scopeCondition(staff), isOpen))
      .orderBy(desc(helpRequests.updatedAt))
      .limit(OPEN_LIMIT),
    select()
      .where(
        and(
          scopeCondition(staff),
          not(isOpen),
          gte(helpRequests.updatedAt, new Date(startedAt - RECENT_CLOSED_MS)),
        ),
      )
      .orderBy(desc(helpRequests.updatedAt))
      .limit(LIST_LIMIT),
  ]);
  return { items: [...open, ...closed].map(toStaffHelpRequest), cursor, ...reset, serverTime };
}

async function loadInScope(db: Db | Tx, staff: StaffPrincipal, id: string) {
  if (hasNoBarangays(staff)) return null;
  const [row] = await db
    .select()
    .from(helpRequests)
    .where(and(eq(helpRequests.id, id), scopeCondition(staff)));
  return row ?? null;
}

export async function getHelpRequestDetail(
  db: Db,
  staff: StaffPrincipal,
  id: string,
): Promise<HelpRequestDetail | null> {
  if (hasNoBarangays(staff)) return null;
  const [row] = await db
    .select(listColumns)
    .from(helpRequests)
    .leftJoin(assignee, eq(assignee.id, helpRequests.assignedTo))
    .leftJoin(possible, possibleInScope(staff))
    .where(and(eq(helpRequests.id, id), scopeCondition(staff)));
  if (!row) return null;

  const events = await db
    .select({ event: helpRequestEvents, actorName: users.name })
    .from(helpRequestEvents)
    .leftJoin(users, eq(users.id, helpRequestEvents.actorUserId))
    .where(eq(helpRequestEvents.helpRequestId, id))
    .orderBy(helpRequestEvents.receivedAt);
  const duplicates = await db
    .select({ id: helpRequests.id, refCode: helpRequests.refCode })
    .from(helpRequests)
    .where(eq(helpRequests.duplicateOf, id))
    .orderBy(helpRequests.refCode);

  return {
    request: toStaffHelpRequest(row),
    events: events.map(({ event, actorName }) => ({
      id: event.id,
      kind: event.kind,
      fromStatus: event.fromStatus,
      toStatus: event.toStatus,
      note: event.note,
      actor: event.actorUserId ? 'staff' : event.actorResidentId ? 'resident' : 'system',
      actorName,
      at: event.clientCreatedAt.toISOString(),
    })),
    duplicates,
  };
}

/** The timestamps and assignment a status change implies. */
function statusChanges(current: HelpRow, to: HelpRequestStatus, staffId: string, now: Date) {
  return {
    status: to,
    updatedAt: now,
    // Reaching "on the way" or "resolved" implies someone saw it.
    acknowledgedAt: to !== 'cancelled' ? (current.acknowledgedAt ?? now) : current.acknowledgedAt,
    resolvedAt: to === 'resolved' || to === 'cancelled' ? now : current.resolvedAt,
    // Acknowledging claims an unassigned request; whoever goes out is the one assigned.
    assignedTo:
      to === 'en_route'
        ? staffId
        : to === 'acknowledged'
          ? (current.assignedTo ?? staffId)
          : current.assignedTo,
  };
}

/**
 * A responder's status change or note. Status only moves forward (DESIGN §7): if two responders
 * update the same request offline, the furthest-along status wins whatever order they arrive in.
 * A change that lost is still kept on the timeline (`status_superseded`) and answered as
 * `duplicate`, so the responder's phone treats it as done and shows the real status on refresh.
 */
export async function applyStaffEvent(
  ctx: AppContext,
  staff: StaffPrincipal,
  input: StaffEventInput,
): Promise<OpOutcome> {
  const { db } = ctx;
  const [existing] = await db
    .select({ id: helpRequestEvents.id })
    .from(helpRequestEvents)
    .where(eq(helpRequestEvents.id, input.eventId));
  if (existing) return { status: 'duplicate' };

  let request = await loadInScope(db, staff, input.helpRequestId);
  if (!request) return rejected('not_found');
  const at = clampToNow(input.at);
  const note = input.note?.trim() || null;

  if (input.kind === 'note') {
    await db.transaction(async (tx) => {
      await tx.insert(helpRequestEvents).values({
        id: input.eventId,
        helpRequestId: request!.id,
        actorUserId: staff.id,
        kind: 'note',
        note,
        clientCreatedAt: at,
      });
      await tx
        .update(helpRequests)
        .set({ updatedAt: new Date() })
        .where(eq(helpRequests.id, request!.id));
    });
    return { status: 'applied', ref: request.refCode };
  }

  const to = input.toStatus!;
  if (to === 'cancelled' && !note) return rejected('reason_required');

  // Optimistic: the UPDATE only applies if nobody changed the status in between; retry if so.
  for (let attempt = 0; attempt < 3; attempt++) {
    const current: HelpRow = request!;
    if (!canTransition(current.status, to, 'staff')) {
      await db.insert(helpRequestEvents).values({
        id: input.eventId,
        helpRequestId: current.id,
        actorUserId: staff.id,
        kind: 'status_superseded',
        fromStatus: current.status,
        toStatus: to,
        note,
        clientCreatedAt: at,
      });
      return { status: 'duplicate', ref: current.refCode, reason: 'superseded' };
    }

    const now = new Date();
    const applied = await db.transaction(async (tx) => {
      const updated = await tx
        .update(helpRequests)
        .set(statusChanges(current, to, staff.id, now))
        .where(and(eq(helpRequests.id, current.id), eq(helpRequests.status, current.status)))
        .returning({ id: helpRequests.id });
      if (updated.length === 0) return false;
      await tx.insert(helpRequestEvents).values({
        id: input.eventId,
        helpRequestId: current.id,
        actorUserId: staff.id,
        kind: 'status',
        fromStatus: current.status,
        toStatus: to,
        note,
        clientCreatedAt: at,
      });
      await propagateToDuplicates(tx, current.id, to, staff.id, now);
      return true;
    });
    if (applied) return { status: 'applied', ref: current.refCode };
    request = await loadInScope(db, staff, input.helpRequestId);
    if (!request) return rejected('not_found');
  }
  return rejected('conflict');
}

/** Requests merged into this one follow its status, so their senders see the same progress. */
async function propagateToDuplicates(
  tx: Tx,
  primaryId: string,
  to: HelpRequestStatus,
  staffId: string,
  now: Date,
) {
  const duplicates = await tx
    .select()
    .from(helpRequests)
    .where(eq(helpRequests.duplicateOf, primaryId));
  for (const duplicate of duplicates) {
    if (!canTransition(duplicate.status, to, 'staff')) continue;
    await tx
      .update(helpRequests)
      .set(statusChanges(duplicate, to, staffId, now))
      .where(eq(helpRequests.id, duplicate.id));
  }
}

/**
 * A request a responder took by radio, phone call or in person (`source = staff`). Works offline
 * through the outbox like everything else. Responders may log requests only in their barangays.
 */
export async function logHelpRequest(
  ctx: AppContext,
  staff: StaffPrincipal,
  input: HelpRequestInput & { id: string; barangayId: number },
): Promise<OpOutcome> {
  const { db } = ctx;
  const [already] = await db
    .select({ refCode: helpRequests.refCode, createdBy: helpRequests.createdByUserId })
    .from(helpRequests)
    .where(eq(helpRequests.id, input.id));
  if (already) {
    return already.createdBy === staff.id
      ? { status: 'duplicate', ref: already.refCode }
      : rejected('id_conflict');
  }

  const [barangay] = await db
    .select({ id: barangays.id })
    .from(barangays)
    .where(and(eq(barangays.id, input.barangayId), eq(barangays.orgId, staff.orgId)));
  if (!barangay) return rejected('unknown_barangay');
  const scope = barangayScope(staff);
  if (scope !== null && !scope.includes(input.barangayId)) return rejected('out_of_scope');

  const [incident] = await db
    .select({ id: incidents.id })
    .from(incidents)
    .where(and(eq(incidents.orgId, staff.orgId), eq(incidents.status, 'active')));
  const lat = input.lat ?? null;
  const lng = input.lng ?? null;
  const reporterPhone = input.reporterPhone ?? null;
  const possibleDuplicateOf = await findPossibleDuplicate(db, {
    id: input.id,
    orgId: staff.orgId,
    residentId: null,
    reporterPhone,
    type: input.type,
    lat,
    lng,
  });
  const clientCreatedAt = clampToNow(input.at);

  const refCode = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(helpRequests)
      .values({
        id: input.id,
        orgId: staff.orgId,
        incidentId: incident?.id ?? null,
        residentId: null,
        reporterName: input.reporterName ?? null,
        reporterPhone,
        type: input.type,
        peopleCount: input.peopleCount,
        barangayId: input.barangayId,
        landmark: input.landmark ?? null,
        lat,
        lng,
        accuracyM: input.accuracyM ?? null,
        notes: input.notes ?? null,
        possibleDuplicateOf,
        source: 'staff',
        verified: true,
        createdByUserId: staff.id,
        clientCreatedAt,
      })
      .onConflictDoNothing({ target: helpRequests.id })
      .returning({ refCode: helpRequests.refCode });
    if (!row) return null;
    await tx.insert(helpRequestEvents).values({
      id: crypto.randomUUID(),
      helpRequestId: input.id,
      actorUserId: staff.id,
      kind: 'created',
      toStatus: 'new',
      clientCreatedAt,
    });
    return row.refCode;
  });
  if (refCode === null) return { status: 'duplicate' };
  return { status: 'applied', ref: refCode };
}

export type MergeOutcome =
  { ok: true } | { ok: false; status: number; code: string; message: string; ref?: number };

/**
 * "Same emergency": `duplicate` is folded into `target`. It disappears from lists, keeps its
 * own history, and from now on follows the target's status — so the family that sent it still
 * sees progress. Requests already merged into `duplicate` move along with it.
 */
export async function mergeHelpRequests(
  db: Db,
  staff: StaffPrincipal,
  duplicateId: string,
  targetId: string,
): Promise<MergeOutcome> {
  if (duplicateId === targetId) {
    return {
      ok: false,
      status: 400,
      code: 'invalid',
      message: 'Cannot merge a request into itself',
    };
  }
  const duplicate = await loadInScope(db, staff, duplicateId);
  const target = await loadInScope(db, staff, targetId);
  if (!duplicate || !target) {
    return { ok: false, status: 404, code: 'not_found', message: 'Request not found' };
  }
  if (duplicate.duplicateOf) {
    return { ok: false, status: 409, code: 'already_merged', message: 'Already merged' };
  }
  if (target.duplicateOf) {
    return {
      ok: false,
      status: 409,
      code: 'target_is_duplicate',
      message: 'That request was itself merged into another one',
    };
  }

  const now = new Date();
  await db.transaction(async (tx) => {
    const follow = canTransition(duplicate.status, target.status, 'staff')
      ? statusChanges(duplicate, target.status, staff.id, now)
      : { updatedAt: now };
    await tx
      .update(helpRequests)
      .set({ ...follow, duplicateOf: target.id, possibleDuplicateOf: null })
      .where(eq(helpRequests.id, duplicate.id));
    await tx
      .update(helpRequests)
      .set({ duplicateOf: target.id, updatedAt: now })
      .where(eq(helpRequests.duplicateOf, duplicate.id));
    await tx.update(helpRequests).set({ updatedAt: now }).where(eq(helpRequests.id, target.id));
    await tx.insert(helpRequestEvents).values([
      {
        id: crypto.randomUUID(),
        helpRequestId: duplicate.id,
        actorUserId: staff.id,
        kind: 'merged',
        note: String(target.refCode),
        clientCreatedAt: now,
      },
      {
        id: crypto.randomUUID(),
        helpRequestId: target.id,
        actorUserId: staff.id,
        kind: 'merged_in',
        note: String(duplicate.refCode),
        clientCreatedAt: now,
      },
    ]);
  });
  return { ok: true };
}

/** A responder looked and decided the flagged request is a separate emergency. */
export async function dismissPossibleDuplicate(
  db: Db,
  staff: StaffPrincipal,
  id: string,
): Promise<boolean> {
  const request = await loadInScope(db, staff, id);
  if (!request) return false;
  if (!request.possibleDuplicateOf) return true;
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .update(helpRequests)
      .set({ possibleDuplicateOf: null, updatedAt: now })
      .where(eq(helpRequests.id, id));
    await tx.insert(helpRequestEvents).values({
      id: crypto.randomUUID(),
      helpRequestId: id,
      actorUserId: staff.id,
      kind: 'not_duplicate',
      clientCreatedAt: now,
    });
  });
  return true;
}
