import {
  HelpRequestDetailSchema,
  HelpRequestListResponseSchema,
  LoginResponseSchema,
  isStaffOp,
  type HelpRequestDetail,
  type HelpRequestInput,
  type HelpRequestStatus,
  type StaffEventInput,
} from '@barangay/shared';
import { apiFetch, ApiError } from './api';
import { db } from './db';
import { enqueue, flushOutbox, onSettled, retrySoon } from './outbox';

/**
 * Responders and admins on this phone. The session token lives in IndexedDB so the staff screens
 * open offline; every action goes through the outbox like a resident's, so a responder in a
 * dead zone can still record "on the way" and "resolved".
 */

export async function signIn(email: string, password: string): Promise<void> {
  const raw = await apiFetch<unknown>('/auth/login', { method: 'POST', json: { email, password } });
  const { token, expiresAt, user } = LoginResponseSchema.parse(raw);
  const previous = await db.staffSession.get('me');
  // A different person on a shared phone must not see the last one's offline copy, and the last
  // one's unsent updates must never go out under the new person's name.
  if (previous && previous.user.id !== user.id) {
    await clearStaffData();
    await discardStaffOps();
  }
  await db.staffSession.put({
    key: 'me',
    token,
    expiresAt,
    user,
    expired: false,
    listCursor: previous?.user.id === user.id ? previous.listCursor : undefined,
  });
  // Anything queued while the session was expired can go now.
  await retrySoon(0);
  void flushOutbox();
}

async function clearStaffData() {
  await db.transaction('rw', [db.staffSession, db.staffRequests, db.staffTimelines], async () => {
    await Promise.all([
      db.staffSession.clear(),
      db.staffRequests.clear(),
      db.staffTimelines.clear(),
    ]);
  });
}

/**
 * Signs out here and on the server. Unsent responder updates are discarded — they must not be
 * sent later under someone else's name (the screen warns first).
 */
export async function signOut(): Promise<void> {
  const session = await db.staffSession.get('me');
  if (session && !session.expired) {
    try {
      await apiFetch('/auth/logout', {
        method: 'POST',
        headers: { authorization: `Bearer ${session.token}` },
      });
    } catch {
      // Offline: the token simply expires on its own. Removing it from the phone is what matters.
    }
  }
  await clearStaffData();
  await discardStaffOps();
}

async function discardStaffOps() {
  await db.outbox.filter((op) => isStaffOp(op.type)).delete();
}

/** Unsent responder updates (they need a signed-in responder to go out). */
export async function pendingStaffOps() {
  return db.outbox
    .where('state')
    .equals('pending')
    .filter((op) => isStaffOp(op.type))
    .toArray();
}

export async function staffFetch<T>(path: string, init: Parameters<typeof apiFetch>[1] = {}) {
  const session = await db.staffSession.get('me');
  if (!session || session.expired) throw new ApiError(401, 'unauthorized', 'Please sign in', null);
  try {
    return await apiFetch<T>(path, {
      ...init,
      headers: { ...init.headers, authorization: `Bearer ${session.token}` },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      await db.staffSession.update('me', { expired: true });
    }
    throw error;
  }
}

let refreshing: Promise<void> | null = null;

/** Brings the offline copy of the request list up to date (only changes after the first time). */
export function refreshStaffList(): Promise<void> {
  refreshing ??= doRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function doRefresh(): Promise<void> {
  const session = await db.staffSession.get('me');
  if (!session || session.expired) return;
  const query = session.listCursor ? `?since=${encodeURIComponent(session.listCursor)}` : '';
  const data = HelpRequestListResponseSchema.parse(
    await staffFetch<unknown>(`/help-requests${query}`),
  );
  await db.transaction('rw', [db.staffRequests, db.staffSession], async () => {
    if (!session.listCursor) await db.staffRequests.clear();
    await db.staffRequests.bulkPut(data.items);
    await db.staffSession.update('me', {
      listCursor: data.cursor,
      listFetchedAt: Date.now(),
      textsWaiting: data.textsWaiting ?? 0,
    });
  });
}

/** Full details and timeline of one request; kept on the phone for offline reading. */
export async function fetchDetail(id: string): Promise<HelpRequestDetail> {
  const detail = HelpRequestDetailSchema.parse(await staffFetch<unknown>(`/help-requests/${id}`));
  await saveDetail(detail);
  return detail;
}

async function saveDetail(detail: HelpRequestDetail) {
  await db.transaction('rw', [db.staffRequests, db.staffTimelines], async () => {
    await db.staffRequests.put(detail.request);
    await db.staffTimelines.put({
      id: detail.request.id,
      events: detail.events,
      duplicates: detail.duplicates,
      fetchedAt: Date.now(),
    });
  });
}

/** Status change or note — queued, so it works without signal. */
export async function sendStaffEvent(
  helpRequestId: string,
  change: { toStatus: Exclude<HelpRequestStatus, 'new'> } | { note: string },
  note: string | null = null,
): Promise<void> {
  const data: StaffEventInput =
    'toStatus' in change
      ? {
          eventId: crypto.randomUUID(),
          helpRequestId,
          kind: 'status',
          toStatus: change.toStatus,
          note,
          at: new Date().toISOString(),
        }
      : {
          eventId: crypto.randomUUID(),
          helpRequestId,
          kind: 'note',
          toStatus: null,
          note: change.note,
          at: new Date().toISOString(),
        };
  await db.transaction('rw', [db.outbox], () => enqueue('help_request.event', data));
  void flushOutbox();
}

/** A request taken by radio, phone or in person. Queued like everything else. */
export async function logRequest(input: Omit<HelpRequestInput, 'id' | 'at'>): Promise<string> {
  const id = crypto.randomUUID();
  const data: HelpRequestInput = { ...input, id, at: new Date().toISOString() };
  await db.transaction('rw', [db.outbox], () => enqueue('help_request.log', data));
  void flushOutbox();
  return id;
}

/** Online only: merging needs the server's current view of both requests. */
export async function mergeInto(id: string, intoId: string): Promise<void> {
  const detail = HelpRequestDetailSchema.parse(
    await staffFetch<unknown>(`/help-requests/${id}/merge`, {
      method: 'POST',
      json: { intoId },
    }),
  );
  await saveDetail(detail);
  await refreshStaffList();
}

export async function markNotDuplicate(id: string): Promise<void> {
  const detail = HelpRequestDetailSchema.parse(
    await staffFetch<unknown>(`/help-requests/${id}/not-duplicate`, { method: 'POST' }),
  );
  await saveDetail(detail);
}

// When the server confirms responder ops, fetch the fresh state so the screens show reality
// (including updates by other responders). Cheap: only what changed since the last pull.
onSettled('help_request.event', async (op) => {
  const { helpRequestId } = op.data as StaffEventInput;
  await Promise.all([refreshStaffList(), fetchDetail(helpRequestId)]).catch(() => {
    // Offline again — the next refresh will catch up.
  });
});
onSettled('help_request.log', async () => {
  await refreshStaffList().catch(() => {});
});
