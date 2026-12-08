import { and, eq, gte, inArray, isNull, ne } from 'drizzle-orm';
import {
  DUPLICATE_RADIUS_KM,
  DUPLICATE_WINDOW_MINUTES,
  OPEN_HELP_STATUSES,
  distanceKm,
  type HelpRequestType,
} from '@barangay/shared';
import type { Db, Tx } from '../db/client';
import { helpRequestEvents, helpRequests } from '../db/schema';

/**
 * Finds an open request that is probably the same emergency (DESIGN §7, layer 3): same phone or
 * same resident, or the same type within ~100 m, in the last 30 minutes. The new request is only
 * *flagged* — a responder decides and merges with one click. We never merge automatically: two
 * families on the same street are two emergencies.
 */
export async function findPossibleDuplicate(
  db: Db | Tx,
  request: {
    id: string;
    orgId: number;
    residentId: string | null;
    reporterPhone: string | null;
    type: HelpRequestType;
    lat: number | null;
    lng: number | null;
  },
): Promise<string | null> {
  const since = new Date(Date.now() - DUPLICATE_WINDOW_MINUTES * 60_000);
  const candidates = await db
    .select({
      id: helpRequests.id,
      residentId: helpRequests.residentId,
      reporterPhone: helpRequests.reporterPhone,
      type: helpRequests.type,
      lat: helpRequests.lat,
      lng: helpRequests.lng,
    })
    .from(helpRequests)
    .where(
      and(
        eq(helpRequests.orgId, request.orgId),
        ne(helpRequests.id, request.id),
        inArray(helpRequests.status, [...OPEN_HELP_STATUSES]),
        isNull(helpRequests.duplicateOf),
        gte(helpRequests.receivedAt, since),
      ),
    )
    .orderBy(helpRequests.receivedAt);

  const match = candidates.find((c) => {
    if (request.residentId && c.residentId === request.residentId) return true;
    if (request.reporterPhone && c.reporterPhone === request.reporterPhone) return true;
    return (
      c.type === request.type &&
      request.lat != null &&
      request.lng != null &&
      c.lat != null &&
      c.lng != null &&
      distanceKm({ lat: request.lat, lng: request.lng }, { lat: c.lat, lng: c.lng }) <=
        DUPLICATE_RADIUS_KM
    );
  });
  return match?.id ?? null;
}

/**
 * The family whose request others were merged into cancelled it. The merged reports may still be
 * real emergencies, so they go back on the list, flagged as possible duplicates of it — a
 * responder decides again. Without this they would stay open but hidden behind a closed request.
 */
export async function releaseDuplicates(tx: Tx, mainId: string, now: Date) {
  await tx
    .update(helpRequests)
    .set({ duplicateOf: null, possibleDuplicateOf: mainId, updatedAt: now })
    .where(
      and(
        eq(helpRequests.duplicateOf, mainId),
        inArray(helpRequests.status, [...OPEN_HELP_STATUSES]),
      ),
    );
}

/**
 * A family asked to cancel a report that was merged into another request. Responders only see
 * the main request, so the ask is recorded there (`cancel_requested`, the same flag as "too late
 * to cancel"): they decide whether the emergency is over.
 */
export async function tellMainRequest(
  tx: Tx,
  report: { duplicateOf: string | null; residentId: string | null },
  ask: { note: string | null; at: Date },
  now: Date,
) {
  if (!report.duplicateOf) return;
  const [main] = await tx
    .select({ id: helpRequests.id, status: helpRequests.status })
    .from(helpRequests)
    .where(eq(helpRequests.id, report.duplicateOf));
  if (!main || !(OPEN_HELP_STATUSES as readonly string[]).includes(main.status)) return;
  await tx.insert(helpRequestEvents).values({
    id: crypto.randomUUID(),
    helpRequestId: main.id,
    actorResidentId: report.residentId,
    kind: 'cancel_requested',
    fromStatus: main.status,
    note: ask.note,
    clientCreatedAt: ask.at,
  });
  await tx.update(helpRequests).set({ updatedAt: now }).where(eq(helpRequests.id, main.id));
}
